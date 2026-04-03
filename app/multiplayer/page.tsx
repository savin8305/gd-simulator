'use client';

import { useAppState } from '@/lib/context/AppContext';
import RoomLobby from '@/components/RoomLobby';
import { GDStage } from '@/types';

export default function MultiplayerPage() {
  const { userProfile, navigateTo, setSelectedTopic } = useAppState();
  return (
    <RoomLobby
      userName={userProfile?.name || 'Player'}
      userAvatar={userProfile?.avatar || ''}
      onStartSolo={() => navigateTo(GDStage.LOBBY)}
      onRoomReady={(room: any) => {
        if (room.topic) {
          setSelectedTopic(room.topic);
          navigateTo(GDStage.DISCUSSION);
        } else {
          navigateTo(GDStage.TOPIC_SELECTION);
        }
      }}
    />
  );
}
