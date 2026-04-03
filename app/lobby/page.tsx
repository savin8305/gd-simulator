'use client';

import { useAppState } from '@/lib/context/AppContext';
import Lobby from '@/components/Lobby';
import { GDStage } from '@/types';

export default function LobbyPage() {
  const { handleStartLobby, navigateTo, modelLoaded } = useAppState();
  return (
    <Lobby
      onStart={handleStartLobby}
      onMultiplayer={() => navigateTo(GDStage.MULTIPLAYER_LOBBY)}
      modelLoaded={modelLoaded}
    />
  );
}
