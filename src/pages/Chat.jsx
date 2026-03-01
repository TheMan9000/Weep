import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { ArrowLeft, Send, Eye, CheckCircle, Briefcase } from 'lucide-react';

const Chat = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [message, setMessage] = useState('');

  const chat = {
    name: 'Jonas Petraitis',
    occupation: 'Developer 👨‍💻',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
    route: 'Vilnius → Kaunas',
    tripId: 1
  };

  const messages = [
    { id: 1, text: 'Hi! Is the seat still available?', sender: 'me', time: '14:20' },
    { id: 2, text: 'Yes, it is! When would you like to travel?', sender: 'them', time: '14:22' },
    { id: 3, text: 'Today at 14:30 works perfectly for me', sender: 'me', time: '14:23' },
    { id: 4, text: 'Great! See you at 14:30!', sender: 'them', time: '14:25' }
  ];

  const handleSend = () => {
    if (!message.trim()) return;
    
    toast({
      title: '🚧 Messaging coming soon!',
      description: 'Real-time chat will be available with backend integration',
    });
    setMessage('');
  };

  const handleViewTrip = () => {
    navigate(`/trip/${chat.tripId}`);
  };

  const handleReserveSeat = () => {
    toast({
      title: '🎉 Seat reserved!',
      description: 'Your reservation has been confirmed',
    });
  };

  return (
    <>
      <Helmet>
        <title>Chat - Weep</title>
        <meta name="description" content={`Chat with ${chat.name}`} />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] flex flex-col">
        <div className="bg-[#FFD43B] px-6 py-4 shadow-md">
          <div className="flex items-center gap-4 mb-3">
            <button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-6 h-6 text-[#1C1C1C]" />
            </button>
            <img
              src={chat.photo}
              alt={chat.name}
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="flex-1">
              <h1 className="text-lg font-bold text-[#1C1C1C]">{chat.name}</h1>
              {chat.occupation ? (
                 <p className="text-sm text-[#1C1C1C]/70 -mt-1">{chat.occupation}</p>
              ) : (
                <p className="text-sm text-[#1C1C1C]/70">{chat.route}</p>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleViewTrip}
              variant="outline"
              className="flex-1 bg-white border-none rounded-full h-10 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" />
              View Trip
            </Button>
            <Button
              onClick={handleReserveSeat}
              className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-10 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Reserve Seat
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                  msg.sender === 'me'
                    ? 'bg-[#FFD43B] text-[#1C1C1C]'
                    : 'bg-white text-[#1C1C1C] shadow-sm'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p className="text-xs opacity-60 mt-1">{msg.time}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white px-6 py-4 shadow-lg">
          <div className="flex gap-3">
            <Input
              placeholder="Type a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 rounded-full h-12 bg-[#F2F2F2] border-none"
            />
            <Button
              onClick={handleSend}
              className="rounded-full w-12 h-12 p-0 bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Chat;