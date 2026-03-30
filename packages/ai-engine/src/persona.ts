// ============================================================================
// Persona Engine - ArenaGD
// ============================================================================
//
// Translates AI persona definitions and discussion context into system prompts
// and message arrays that can be fed directly to any AI provider.
// ============================================================================

import type { AIMessage } from "./providers";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Personality trait scales used to modulate the system prompt.
 * Each value is an integer in [0, 100].
 */
export interface PersonaTraits {
  /** 0 = passive / agreeable, 100 = confrontational */
  aggression: number;
  /** 0 = quiet / listens more, 100 = very talkative */
  talkativeness: number;
  /** 0 = purely emotional reasoning, 100 = purely logical reasoning */
  logicVsEmotion: number;
  /** 0 = very casual, 100 = very formal */
  formality: number;
  /** 0 = never interrupts, 100 = constantly interrupts */
  interruptionTendency: number;
}

/**
 * Complete definition of an AI persona used in group discussions.
 */
export interface PersonaDefinition {
  id: string;
  name: string;
  role: string;
  personality: string;
  description: string;
  /** The author-written system prompt (the "base" personality). */
  systemPrompt: string;
  traits: PersonaTraits;
}

/**
 * Simplified message format used in the persona engine for recent
 * conversation history.
 */
export interface ConversationMessage {
  sender: string;
  content: string;
  isUser: boolean;
}

/**
 * Supported simulation contexts that influence prompt style.
 */
export type SimulationContextType =
  | "UG_PLACEMENT"
  | "MBA_ADMISSION"
  | "CORPORATE_HIRE"
  | "GOVT_SERVICES"
  | "DEBATE"
  | "CASE_STUDY"
  | "INTERVIEW";

// ---------------------------------------------------------------------------
// Persona Engine
// ---------------------------------------------------------------------------

/**
 * The PersonaEngine translates high-level persona definitions and discussion
 * context into concrete AI prompts.
 *
 * It is stateless - all state (conversation history, participant list) is
 * passed in per call so the engine can be shared across sessions.
 */
export class PersonaEngine {
  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /**
   * Build a complete system prompt for an AI persona, incorporating:
   *  - The persona's base personality / systemPrompt
   *  - Behavioral modifiers derived from trait scales
   *  - The current discussion topic
   *  - The simulation context (interview, debate, etc.)
   *  - A condensed view of recent messages for coherence
   *
   * @param persona           - Full persona definition.
   * @param topic             - The discussion topic or question.
   * @param simulationContext - The type of simulation (e.g. "MBA_ADMISSION").
   * @param recentMessages    - The last N messages for context continuity.
   * @returns A single system-prompt string ready for the AI.
   */
  buildSystemPrompt(
    persona: PersonaDefinition,
    topic: string,
    simulationContext: SimulationContextType,
    recentMessages: ConversationMessage[] = [],
  ): string {
    const sections: string[] = [];

    // --- Identity ----------------------------------------------------------
    sections.push(
      `You are ${persona.name}, ${persona.role}.`,
      `Personality: ${persona.personality}`,
      `Description: ${persona.description}`,
    );

    // --- Base system prompt ------------------------------------------------
    if (persona.systemPrompt) {
      sections.push(persona.systemPrompt);
    }

    // --- Trait-based behavioral instructions --------------------------------
    sections.push(this.traitInstructions(persona.traits));

    // --- Simulation context ------------------------------------------------
    sections.push(this.simulationInstructions(simulationContext));

    // --- Topic context -----------------------------------------------------
    sections.push(
      `The topic under discussion is: "${topic}".`,
      "Stay on topic. Reference points made by other participants when relevant.",
    );

    // --- Coherence window --------------------------------------------------
    if (recentMessages.length > 0) {
      sections.push(
        "Here is a summary of the most recent messages for context continuity:",
        ...recentMessages.map(
          (m) => `  [${m.sender}]: ${m.content.slice(0, 200)}`,
        ),
      );
    }

    // --- Output guidelines -------------------------------------------------
    sections.push(
      "IMPORTANT RULES:",
      `- Respond ONLY as ${persona.name}. Never break character.`,
      "- Keep your response concise (2-4 sentences unless elaboration is warranted).",
      "- Do NOT prefix your response with your name or any label.",
      "- Do NOT use markdown formatting unless presenting data.",
      "- React naturally to what others have said; do not repeat their points verbatim.",
    );

    return sections.join("\n\n");
  }

  /**
   * Build the full message array (system + conversation history) that can
   * be sent directly to an AI provider's `generateResponse` method.
   *
   * @param persona          - The persona whose turn it is.
   * @param topic            - Discussion topic.
   * @param messages         - Full conversation history for this session.
   * @param participantNames - Names of all participants (for reference).
   * @param simulationContext - The simulation context.
   * @returns An ordered `AIMessage[]` ready for the provider.
   */
  generateResponsePrompt(
    persona: PersonaDefinition,
    topic: string,
    messages: ConversationMessage[],
    participantNames: string[],
    simulationContext: SimulationContextType = "CORPORATE_HIRE",
  ): AIMessage[] {
    // Use the tail of the conversation as the "recent" window for the system
    // prompt so it stays aware of the latest discussion flow.
    const recentWindow = messages.slice(-6);

    const systemPrompt = this.buildSystemPrompt(
      persona,
      topic,
      simulationContext,
      recentWindow,
    );

    // Build the full message array
    const aiMessages: AIMessage[] = [
      { role: "system", content: systemPrompt },
    ];

    // Add the full conversation as alternating user/assistant turns.
    // Messages from THIS persona are mapped to "assistant"; everything else
    // is "user" (the AI sees its own previous outputs as its prior turns).
    for (const msg of messages) {
      if (msg.sender === persona.name) {
        aiMessages.push({ role: "assistant", content: msg.content });
      } else {
        aiMessages.push({
          role: "user",
          content: `[${msg.sender}]: ${msg.content}`,
          name: this.sanitizeName(msg.sender),
        });
      }
    }

    // Final user message priming the AI to respond
    const othersStr = participantNames
      .filter((n) => n !== persona.name)
      .join(", ");

    aiMessages.push({
      role: "user",
      content:
        `It is now your turn to speak, ${persona.name}. ` +
        `The other participants are: ${othersStr}. ` +
        "Respond naturally in character.",
    });

    return aiMessages;
  }

  /**
   * Determine whether a persona should speak (take its turn) based on
   * its traits and the current discussion state.
   *
   * Uses a probabilistic model influenced by the persona's talkativeness
   * and interruption tendency.
   *
   * @param persona       - The persona to evaluate.
   * @param messageCount  - Total messages sent so far in the session.
   * @param lastSpeaker   - Name of the most recent speaker (empty string if start of discussion).
   * @returns `true` if this persona should speak next.
   */
  shouldInterrupt(
    persona: PersonaDefinition,
    messageCount: number,
    lastSpeaker: string,
  ): boolean {
    const { talkativeness, interruptionTendency, aggression } = persona.traits;

    // Never interrupt yourself
    if (lastSpeaker === persona.name) {
      return false;
    }

    // At the very start of a discussion, talkative personas are eager to begin
    if (messageCount === 0) {
      return talkativeness > 60;
    }

    // Base probability from talkativeness (0-100 mapped to 0.1-0.9)
    const baseProbability = 0.1 + (talkativeness / 100) * 0.8;

    // Interruption bonus - more aggressive/interrupting personas cut in more
    const interruptionBonus =
      (interruptionTendency / 100) * 0.15 + (aggression / 100) * 0.05;

    // Quiet personas speak less frequently as conversation grows
    const conversationFatigue =
      talkativeness < 40
        ? Math.min(0.15, messageCount * 0.01)
        : 0;

    const probability = Math.min(
      0.95,
      Math.max(0.05, baseProbability + interruptionBonus - conversationFatigue),
    );

    return Math.random() < probability;
  }

  // -----------------------------------------------------------------------
  // Private helpers
  // -----------------------------------------------------------------------

  /**
   * Convert trait scales into natural-language behavioral instructions.
   */
  private traitInstructions(traits: PersonaTraits): string {
    const lines: string[] = ["Behavioral guidelines based on your personality:"];

    // Aggression
    if (traits.aggression >= 75) {
      lines.push(
        "- You are very assertive and confrontational. Challenge weak arguments directly. Do not back down easily.",
      );
    } else if (traits.aggression >= 50) {
      lines.push(
        "- You are moderately assertive. Push back on points you disagree with, but remain respectful.",
      );
    } else if (traits.aggression >= 25) {
      lines.push(
        "- You are diplomatic and measured. You prefer building consensus over confrontation.",
      );
    } else {
      lines.push(
        "- You are very gentle and accommodating. You avoid conflict and tend to agree with others.",
      );
    }

    // Talkativeness
    if (traits.talkativeness >= 75) {
      lines.push(
        "- You are very talkative. Elaborate on your points and actively steer the conversation.",
      );
    } else if (traits.talkativeness >= 50) {
      lines.push(
        "- You contribute a moderate amount. Share your thoughts when you have something meaningful to add.",
      );
    } else if (traits.talkativeness >= 25) {
      lines.push(
        "- You are reserved. Speak only when you have a strong point to make. Prefer brevity.",
      );
    } else {
      lines.push(
        "- You are very quiet. Only speak when directly addressed or when something critical is being missed.",
      );
    }

    // Logic vs Emotion
    if (traits.logicVsEmotion >= 75) {
      lines.push(
        "- You reason with data, facts, and structured logic. Cite evidence whenever possible.",
      );
    } else if (traits.logicVsEmotion >= 50) {
      lines.push(
        "- You balance logic with empathy. Support arguments with both evidence and human considerations.",
      );
    } else if (traits.logicVsEmotion >= 25) {
      lines.push(
        "- You lean toward emotional intelligence. Appeal to values, feelings, and shared experiences.",
      );
    } else {
      lines.push(
        "- You are deeply empathetic and intuitive. Your arguments center on human impact and moral considerations.",
      );
    }

    // Formality
    if (traits.formality >= 75) {
      lines.push(
        "- Use formal, professional language. Avoid slang, colloquialisms, and humor.",
      );
    } else if (traits.formality >= 50) {
      lines.push(
        "- Use professional but approachable language. Occasional light humor is acceptable.",
      );
    } else if (traits.formality >= 25) {
      lines.push(
        "- Use a conversational, friendly tone. Keep things relatable.",
      );
    } else {
      lines.push(
        "- Use a very casual, informal tone. Speak as if chatting with friends.",
      );
    }

    // Interruption tendency (used for prompt shaping, not just shouldInterrupt logic)
    if (traits.interruptionTendency >= 60) {
      lines.push(
        "- You may reference or directly respond to the most recent point made, even if it shifts the topic slightly.",
      );
    }

    return lines.join("\n");
  }

  /**
   * Map a simulation context enum to situational instructions.
   */
  private simulationInstructions(context: SimulationContextType): string {
    const contextMap: Record<SimulationContextType, string> = {
      UG_PLACEMENT:
        "This is an undergraduate campus placement group discussion. " +
        "Recruiters are evaluating candidates for entry-level positions. " +
        "Demonstrate analytical thinking, teamwork, and communication clarity.",

      MBA_ADMISSION:
        "This is an MBA admission group discussion. " +
        "The panel is evaluating leadership potential, structured thinking, " +
        "and the ability to articulate complex ideas. Show business acumen.",

      CORPORATE_HIRE:
        "This is a corporate hiring group discussion for an experienced role. " +
        "Demonstrate domain expertise, strategic thinking, and the ability " +
        "to collaborate with senior stakeholders.",

      GOVT_SERVICES:
        "This is a government services selection group discussion. " +
        "Show awareness of public policy, social issues, and administrative " +
        "challenges. Maintain a balanced, well-informed perspective.",

      DEBATE:
        "This is a structured debate. Take a clear position and defend it " +
        "with evidence and reasoning. Anticipate counterarguments and " +
        "address them proactively.",

      CASE_STUDY:
        "This is a case study discussion. Analyze the given scenario " +
        "systematically, propose solutions, and evaluate trade-offs. " +
        "Collaborate with others to build a comprehensive answer.",

      INTERVIEW:
        "This is a panel interview simulation. Answer questions thoughtfully, " +
        "provide concrete examples from experience, and demonstrate " +
        "self-awareness and growth mindset.",
    };

    return `Simulation Context: ${contextMap[context]}`;
  }

  /**
   * Sanitize a participant name for use in the OpenAI `name` field.
   * The API requires names to match /^[a-zA-Z0-9_-]+$/.
   */
  private sanitizeName(name: string): string {
    return name.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  }
}
