// ============================================================================
// Session Evaluator - ArenaGD
// ============================================================================
//
// Generates structured evaluation prompts and parses AI-generated evaluation
// reports for group discussion sessions.
// ============================================================================

import type { AIMessage } from "./providers";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * A single message in the session transcript.
 */
export interface TranscriptMessage {
  sender: string;
  content: string;
  isUser: boolean;
  timestamp: number;
}

/**
 * Simulation context label used to tailor evaluation criteria.
 */
export type EvaluationContext =
  | "UG_PLACEMENT"
  | "MBA_ADMISSION"
  | "CORPORATE_HIRE"
  | "GOVT_SERVICES"
  | "DEBATE"
  | "CASE_STUDY"
  | "INTERVIEW";

/**
 * A single data point in the sentiment-over-time series.
 */
export interface SentimentTimePoint {
  turn: number;
  sentiment: string;
  score: number;
}

/**
 * Structured evaluation report returned after parsing the AI response.
 */
export interface EvaluationReport {
  overallSummary: string;
  sentimentAnalysis: {
    tone: string;
    emotionalStability: number;
    dominantSentiment: string;
    sentimentOverTime: SentimentTimePoint[];
  };
  scores: {
    contentLogic: number;
    communicationSkills: number;
    confidenceAssertiveness: number;
    listeningResponse: number;
    leadershipPotential: number;
  };
  strengths: string[];
  weaknesses: string[];
  missedOpportunities: string[];
  sampleResponses: string[];
  executiveVerdict: string;
}

// ---------------------------------------------------------------------------
// Evaluator
// ---------------------------------------------------------------------------

/**
 * The SessionEvaluator produces evaluation prompts and parses AI-generated
 * evaluation reports.
 *
 * Usage flow:
 *  1. Call {@link evaluateSession} to get an `AIMessage[]` prompt.
 *  2. Send the prompt to any AI provider via the orchestrator.
 *  3. Pass the raw AI text response to {@link parseEvaluationResponse}.
 *
 * The evaluator is stateless and can be shared across sessions.
 */
export class SessionEvaluator {
  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /**
   * Build the full `AIMessage[]` array that, when sent to an AI model,
   * will produce a structured JSON evaluation of the user's performance.
   *
   * The prompt instructs the AI to analyze the session transcript and
   * return a JSON object matching the {@link EvaluationReport} schema.
   *
   * @param messages          - Complete ordered session transcript.
   * @param userName          - Display name of the human participant being evaluated.
   * @param topic             - The discussion topic.
   * @param simulationContext - The type of simulation (e.g. "MBA_ADMISSION").
   * @returns An `AIMessage[]` ready to be sent to a provider.
   */
  evaluateSession(
    messages: TranscriptMessage[],
    userName: string,
    topic: string,
    simulationContext: EvaluationContext,
  ): AIMessage[] {
    const transcript = this.formatTranscript(messages, userName);
    const userMessageCount = messages.filter((m) => m.isUser).length;
    const totalMessageCount = messages.length;

    const systemPrompt = `You are an expert Group Discussion evaluator and communication coach. You will receive a complete transcript of a group discussion session and must evaluate the performance of the participant named "${userName}".

EVALUATION CONTEXT:
- Simulation type: ${this.contextLabel(simulationContext)}
- Topic: "${topic}"
- Total messages in session: ${totalMessageCount}
- Messages from ${userName}: ${userMessageCount}

SCORING CRITERIA (each 0-10, use decimals for precision):

1. Content & Logical Reasoning (contentLogic):
   - Quality and relevance of arguments
   - Use of facts, data, and examples
   - Logical structure and coherence
   - Depth of analysis

2. Communication Clarity & Articulation (communicationSkills):
   - Clarity of expression
   - Grammar and vocabulary
   - Ability to convey complex ideas simply
   - Persuasiveness

3. Confidence & Assertiveness (confidenceAssertiveness):
   - Willingness to state opinions
   - Ability to defend positions under challenge
   - Tone and conviction
   - Handling of disagreements

4. Active Listening & Response Quality (listeningResponse):
   - References to others' points
   - Building upon previous arguments
   - Appropriate counterarguments
   - Showing understanding before disagreeing

5. Leadership & Initiative (leadershipPotential):
   - Opening or advancing the discussion
   - Summarizing key points
   - Mediating between viewpoints
   - Bringing the group toward conclusions

SENTIMENT ANALYSIS:
- Analyze the emotional tone of ${userName}'s messages over time.
- Track sentiment changes across the session (from first to last message).
- For each of ${userName}'s messages, assign a turn number, a sentiment label, and a score (-1.0 to 1.0).

STRENGTHS & WEAKNESSES:
- Provide 3-5 specific, evidence-based strengths (quote or reference specific messages).
- Provide 3-5 specific weaknesses with actionable improvement suggestions.
- Identify 2-3 missed opportunities where ${userName} could have made stronger points.

SAMPLE RESPONSES:
- Provide 2-3 example responses that ${userName} could have given at key moments to perform better.

EXECUTIVE VERDICT:
- A concise 2-3 sentence verdict summarizing whether ${userName} would pass/fail this evaluation and why.

You MUST respond with ONLY a valid JSON object matching this exact schema (no markdown, no code fences, no explanation outside JSON):

{
  "overallSummary": "string - 3-4 sentence overview of performance",
  "sentimentAnalysis": {
    "tone": "string - overall tone descriptor",
    "emotionalStability": "number 0-10",
    "dominantSentiment": "string - most common sentiment",
    "sentimentOverTime": [
      { "turn": "number", "sentiment": "string", "score": "number -1 to 1" }
    ]
  },
  "scores": {
    "contentLogic": "number 0-10",
    "communicationSkills": "number 0-10",
    "confidenceAssertiveness": "number 0-10",
    "listeningResponse": "number 0-10",
    "leadershipPotential": "number 0-10"
  },
  "strengths": ["string - specific observation with evidence"],
  "weaknesses": ["string - specific observation with suggestion"],
  "missedOpportunities": ["string - specific moment and what could have been said"],
  "sampleResponses": ["string - example better response for a specific moment"],
  "executiveVerdict": "string - pass/fail verdict with reasoning"
}`;

    return [
      { role: "system" as const, content: systemPrompt },
      {
        role: "user" as const,
        content: `Here is the full session transcript. Evaluate ${userName}'s performance.\n\n${transcript}`,
      },
    ];
  }

  /**
   * Parse a raw AI text response into a typed {@link EvaluationReport}.
   *
   * The method is resilient to:
   *  - Responses wrapped in markdown code fences.
   *  - Minor JSON formatting issues.
   *  - Missing optional fields (sensible defaults are applied).
   *
   * @param rawResponse - The raw string returned by the AI model.
   * @returns A validated and normalised `EvaluationReport`.
   * @throws {Error} If the response cannot be parsed as JSON at all.
   */
  parseEvaluationResponse(rawResponse: string): EvaluationReport {
    const jsonStr = this.extractJson(rawResponse);
    let parsed: Record<string, unknown>;

    try {
      parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    } catch {
      throw new Error(
        "[SessionEvaluator] Failed to parse evaluation response as JSON. " +
          `Raw response starts with: "${rawResponse.slice(0, 200)}"`,
      );
    }

    return this.normalizeReport(parsed);
  }

  // -----------------------------------------------------------------------
  // Private helpers
  // -----------------------------------------------------------------------

  /**
   * Format a transcript into a readable string for the AI prompt.
   * Marks the evaluated user's messages with a special indicator.
   */
  private formatTranscript(
    messages: TranscriptMessage[],
    userName: string,
  ): string {
    return messages
      .map((msg, idx) => {
        const marker = msg.sender === userName ? " [EVALUATED USER]" : "";
        return `[Turn ${idx + 1}] ${msg.sender}${marker}: ${msg.content}`;
      })
      .join("\n\n");
  }

  /**
   * Map simulation context to a human-readable label.
   */
  private contextLabel(context: EvaluationContext): string {
    const labels: Record<EvaluationContext, string> = {
      UG_PLACEMENT: "Undergraduate Campus Placement",
      MBA_ADMISSION: "MBA Admission Panel",
      CORPORATE_HIRE: "Corporate Hiring Discussion",
      GOVT_SERVICES: "Government Services Selection",
      DEBATE: "Structured Debate",
      CASE_STUDY: "Case Study Analysis",
      INTERVIEW: "Panel Interview",
    };
    return labels[context];
  }

  /**
   * Extract a JSON object from a string that may be wrapped in markdown
   * code fences or contain preamble text.
   */
  private extractJson(raw: string): string {
    // Try to extract from markdown code fences first
    const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      return fenceMatch[1].trim();
    }

    // Try to find a JSON object by matching the outermost braces
    const firstBrace = raw.indexOf("{");
    const lastBrace = raw.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return raw.slice(firstBrace, lastBrace + 1);
    }

    // Last resort: return the whole thing and let JSON.parse decide
    return raw.trim();
  }

  /**
   * Normalize a parsed JSON object into a fully typed `EvaluationReport`,
   * applying defaults for any missing fields.
   */
  private normalizeReport(
    data: Record<string, unknown>,
  ): EvaluationReport {
    const scores = (data.scores ?? {}) as Record<string, unknown>;
    const sentiment = (data.sentimentAnalysis ?? {}) as Record<
      string,
      unknown
    >;
    const sentimentOverTime = Array.isArray(sentiment.sentimentOverTime)
      ? (sentiment.sentimentOverTime as Record<string, unknown>[]).map(
          (point) => ({
            turn: this.toNumber(point.turn, 0),
            sentiment: String(point.sentiment ?? "neutral"),
            score: this.toNumber(point.score, 0),
          }),
        )
      : [];

    return {
      overallSummary: String(data.overallSummary ?? "No summary available."),
      sentimentAnalysis: {
        tone: String(sentiment.tone ?? "neutral"),
        emotionalStability: this.clamp(
          this.toNumber(sentiment.emotionalStability, 5),
          0,
          10,
        ),
        dominantSentiment: String(
          sentiment.dominantSentiment ?? "neutral",
        ),
        sentimentOverTime,
      },
      scores: {
        contentLogic: this.clamp(this.toNumber(scores.contentLogic, 0), 0, 10),
        communicationSkills: this.clamp(
          this.toNumber(scores.communicationSkills, 0),
          0,
          10,
        ),
        confidenceAssertiveness: this.clamp(
          this.toNumber(scores.confidenceAssertiveness, 0),
          0,
          10,
        ),
        listeningResponse: this.clamp(
          this.toNumber(scores.listeningResponse, 0),
          0,
          10,
        ),
        leadershipPotential: this.clamp(
          this.toNumber(scores.leadershipPotential, 0),
          0,
          10,
        ),
      },
      strengths: this.toStringArray(data.strengths),
      weaknesses: this.toStringArray(data.weaknesses),
      missedOpportunities: this.toStringArray(data.missedOpportunities),
      sampleResponses: this.toStringArray(data.sampleResponses),
      executiveVerdict: String(
        data.executiveVerdict ?? "Evaluation could not be completed.",
      ),
    };
  }

  /**
   * Safely convert an unknown value to a number.
   */
  private toNumber(value: unknown, fallback: number): number {
    if (typeof value === "number" && !Number.isNaN(value)) return value;
    if (typeof value === "string") {
      const n = parseFloat(value);
      if (!Number.isNaN(n)) return n;
    }
    return fallback;
  }

  /**
   * Clamp a number to a range.
   */
  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Safely convert an unknown value to a string array.
   */
  private toStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
      .filter((item) => item != null)
      .map((item) => String(item));
  }
}
