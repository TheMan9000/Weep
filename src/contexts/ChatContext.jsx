import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
};

export const ChatProvider = ({ children }) => {
  const { user } = useUser();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const subscriptionRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      cleanupSubscription();
    }
  }, [user]);

  const fetchMessages = async (tripId) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: true });

    if (error) console.error('Error fetching messages:', error);
    else setMessages(data || []);
    
    setLoading(false);
  };

  const subscribeToChat = (tripId) => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
    }

    const channel = supabase
      .channel(`chat:${tripId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `trip_id=eq.${tripId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    subscriptionRef.current = channel;
  };

  const sendMessage = async (tripId, content, recipientId = null, senderName = 'User') => {
    if (!user) return;

    const { error } = await supabase.from('messages').insert([
      {
        trip_id: tripId,
        sender_id: user.id,
        recipient_id: recipientId,
        content,
        sender_name: senderName
      },
    ]);

    if (error) throw error;
  };

  const cleanupSubscription = () => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;
    }
  };

  return (
    <ChatContext.Provider value={{ 
      messages, 
      loading, 
      fetchMessages, 
      subscribeToChat, 
      sendMessage,
      cleanupSubscription 
    }}>
      {children}
    </ChatContext.Provider>
  );
};