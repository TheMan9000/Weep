import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Send, Users, User, Loader2, MessageCircle } from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useUser } from '@/contexts/UserContext';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/lib/supabase'; // <-- Pridėtas Supabase importas saugumo patikrai

const ChatInterface = ({ isOpen, onClose, tripId, driverId, otherPartyName, otherPartyId }) => {
  const { messages, sendMessage, fetchMessages, subscribeToChat, cleanupSubscription, loading } = useChat();
  const { user } = useUser();
  const [inputText, setInputText] = useState('');
  const [activeTab, setActiveTab] = useState('group'); 
  const messagesEndRef = useRef(null);

  // Saugumo būsenos autorizacijai tikrinti
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);

  // Patikriname, ar prisijungęs vartotojas turi teisę matyti grupinį pokalbį
  useEffect(() => {
    const verifyChatAccess = async () => {
      if (!user || !tripId) {
        setIsConfirmed(false);
        setCheckingAccess(false);
        return;
      }

      try {
        setCheckingAccess(true);

        // 1. Surandame tikslų vairuotojo ID (jeigu jis nebuvo perduotas per props)
        let currentDriverId = driverId;
        if (!currentDriverId) {
          const { data: tripData } = await supabase
            .from('trips')
            .select('driver_id')
            .eq('id', tripId)
            .maybeSingle();
          if (tripData) currentDriverId = tripData.driver_id;
        }

        // 2. Jeigu vartotojas yra šios kelionės vairuotojas - prieiga suteikiama
        if (user.id === currentDriverId) {
          setIsConfirmed(true);
          setCheckingAccess(false);
          return;
        }

        // 3. Jei ne vairuotojas, tikriname ar egzistuoja patvirtinta šio keleivio rezervacija
        const { data: booking, error } = await supabase
          .from('bookings')
          .select('id')
          .eq('trip_id', tripId)
          .eq('passenger_id', user.id)
          .maybeSingle();

        if (error) throw error;

        setIsConfirmed(!!booking);
      } catch (err) {
        console.error("Klaida tikrinant pokalbio teises:", err);
        setIsConfirmed(false);
      } finally {
        setCheckingAccess(false);
      }
    };

    if (isOpen) {
      verifyChatAccess();
    }
  }, [isOpen, tripId, user, driverId]);

  // Jeigu vartotojas nėra patvirtintas - neleidžiame jam būti "group" skirtuke
  useEffect(() => {
    if (!checkingAccess) {
      if (!isConfirmed) {
        setActiveTab('private');
      } else {
        setActiveTab('group');
      }
    }
  }, [isConfirmed, checkingAccess]);

  useEffect(() => {
    if (isOpen && tripId && isConfirmed) {
      fetchMessages(tripId);
      subscribeToChat(tripId);
    }
    return () => cleanupSubscription();
  }, [isOpen, tripId, isConfirmed]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTab, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    let recipientId = null;

    if (activeTab === 'private') {
      if (!driverId) {
        console.error("Nepavyko išsiųsti asmeninės žinutės: Vairuotojo ID nerastas.");
        return;
      }
      
      if (user.id === driverId) {
        if (otherPartyId) {
          recipientId = otherPartyId;
        } else {
          console.warn("Vairuotojas negali rašyti asmeninės žinutės be pasirinkto keleivio.");
          return; 
        }
      } else {
        recipientId = driverId;
      }
    } else {
      // Saugumo patikra prieš išsiunčiant grupinę žinutę
      if (!isConfirmed) {
        console.error("Neturite teisės rašyti į šį grupinį pokalbį.");
        return;
      }
    }

    try {
      await sendMessage(tripId, inputText, recipientId, user.user_metadata?.full_name || 'User');
      setInputText('');
    } catch (error) {
      console.error("Nepavyko išsiųsti žinutės:", error);
    }
  };

  const filteredMessages = messages.filter(msg => {
    if (activeTab === 'group') {
      // Saugumo filtras UI pusėje: nepatvirtintiems vartotojams negrąžiname jokių grupinių žinučių
      if (!isConfirmed) return false;
      return !msg.recipient_id; 
    } else {
      const myId = user.id;

      if (myId === driverId) {
         if (otherPartyId) {
            return (
              (msg.sender_id === otherPartyId && msg.recipient_id === driverId) || 
              (msg.sender_id === driverId && msg.recipient_id === otherPartyId)   
            );
         }
         return (
            (msg.recipient_id === driverId) || 
            (msg.sender_id === driverId && msg.recipient_id)
         );
      } 
      
      else {
        return (
          (msg.sender_id === myId && msg.recipient_id === driverId) || 
          (msg.sender_id === driverId && msg.recipient_id === myId)    
        );
      }
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-end md:items-center justify-center p-0 md:p-4">
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        className="bg-white w-full md:max-w-md h-[85vh] md:h-[600px] md:rounded-2xl rounded-t-2xl flex flex-col shadow-xl overflow-hidden"
      >
        <div className="p-3 border-b flex justify-between items-center bg-white shadow-sm z-10">
           <div className="flex flex-col">
             <h3 className="font-bold text-lg leading-tight">
                {activeTab === 'group' ? 'Trip Group Chat' : (otherPartyId ? `Chat with ${otherPartyName}` : 'Private Messages')}
             </h3>
             <span className="text-xs text-green-600 flex items-center gap-1">
               <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></span>
               Live
             </span>
           </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-gray-100">
            <X className="w-6 h-6" />
          </Button>
        </div>
        
        {/* Grupinio pokalbio skirtuką (Tabs) rodome TIK patvirtintiems nariams */}
        {isConfirmed && !checkingAccess && (
          <div className="px-4 pt-2 bg-white border-b">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="group" className="gap-2">
                    <Users className="w-4 h-4" /> Group
                </TabsTrigger>
                <TabsTrigger value="private" className="gap-2">
                    <User className="w-4 h-4" /> Private
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F4F5]">
          {checkingAccess || loading ? (
             <div className="flex justify-center pt-10">
               <Loader2 className="w-6 h-6 animate-spin text-gray-400"/>
             </div>
          ) : filteredMessages.length === 0 ? (
            <div className="text-center text-gray-400 mt-10 text-sm flex flex-col items-center">
              <MessageCircle className="w-10 h-10 mb-2 opacity-20" />
              <p>No messages yet.</p>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const isMe = msg.sender_id === user.id;
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl shadow-sm text-sm ${
                    isMe 
                      ? 'bg-[#1C1C1C] text-white rounded-br-none' 
                      : 'bg-white border border-gray-200 text-[#1C1C1C] rounded-bl-none'
                  }`}>
                    {(!isMe && (activeTab === 'group' || (user.id === driverId && !otherPartyId))) && (
                       <p className="text-[10px] font-bold text-[#FFD43B] mb-0.5">{msg.sender_name}</p>
                    )}
                    <p className="leading-relaxed">{msg.content}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 px-1">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="p-3 border-t bg-white flex gap-2 items-center">
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={activeTab === 'group' ? "Message everyone..." : (user.id === driverId && !otherPartyId ? "Select a passenger to reply" : "Message privately...")}
            disabled={activeTab === 'private' && user.id === driverId && !otherPartyId}
            className="rounded-full bg-gray-100 border-none h-12 px-4"
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={activeTab === 'private' && user.id === driverId && !otherPartyId}
            className="rounded-full w-12 h-12 bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 shrink-0"
          >
            <Send className="w-5 h-5 ml-0.5" />
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default ChatInterface;