import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import { MessageCircle } from 'lucide-react';

const mockChats = [
  {
    id: 1,
    name: 'Jonas Petraitis',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
    route: 'Vilnius → Kaunas',
    lastMessage: 'See you at 14:30!',
    time: '10 min ago',
    unread: 2
  },
  {
    id: 2,
    name: 'Ieva Kazlauskaitė',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    route: 'Vilnius → Klaipėda',
    lastMessage: 'Is luggage space available?',
    time: '1 hour ago',
    unread: 0
  }
];

const Messages = () => {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Messages - Weep</title>
        <meta name="description" content="Your carpool conversations" />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-24">
        <div className="bg-[#FFD43B] px-6 py-6 shadow-md">
          <h1 className="text-2xl font-bold text-[#1C1C1C]">Messages</h1>
        </div>

        <div className="px-6 mt-6 space-y-3">
          {mockChats.map((chat, index) => (
            <motion.div
              key={chat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => navigate(`/chat/${chat.id}`)}
              className="bg-white rounded-2xl p-4 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img
                    src={chat.photo}
                    alt={chat.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                  {chat.unread > 0 && (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-[#FFD43B] rounded-full flex items-center justify-center text-xs font-bold text-[#1C1C1C]">
                      {chat.unread}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-[#1C1C1C]">{chat.name}</h3>
                    <span className="text-xs text-[#1C1C1C]/60">{chat.time}</span>
                  </div>
                  <p className="text-sm text-[#1C1C1C]/60 mb-1">{chat.route}</p>
                  <p className="text-sm text-[#1C1C1C]/80 truncate">{chat.lastMessage}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <BottomNav active="messages" />
      </div>
    </>
  );
};

export default Messages;