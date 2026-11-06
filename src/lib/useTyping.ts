import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

// Shows "typing..." to the other person. Uses a Realtime broadcast channel,
// so nothing is written to the database.
export function useTyping(roomId: string | null | undefined, myId: string | undefined) {
  const [someoneTyping, setSomeoneTyping] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const readyRef = useRef(false);
  const lastSentRef = useRef(0);
  const hideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!roomId || !myId) return;
    readyRef.current = false;
    const channel = supabase
      .channel(`typing-${roomId}`)
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.userId === myId) return;
        setSomeoneTyping(true);
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = window.setTimeout(() => setSomeoneTyping(false), 2500);
      })
      .subscribe((status) => {
        readyRef.current = status === 'SUBSCRIBED';
      });
    channelRef.current = channel;
    return () => {
      window.clearTimeout(hideTimerRef.current);
      setSomeoneTyping(false);
      readyRef.current = false;
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [roomId, myId]);

  // Call on every keystroke. Sends at most once every 1.5 seconds.
  const notifyTyping = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || !readyRef.current || !myId) return;
    const now = Date.now();
    if (now - lastSentRef.current < 1500) return;
    lastSentRef.current = now;
    channel.send({ type: 'broadcast', event: 'typing', payload: { userId: myId } });
  }, [myId]);

  return { someoneTyping, notifyTyping };
}
