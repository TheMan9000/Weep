import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUser } from '@/contexts/UserContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  ArrowLeft, Shield, Bell, Trash2, 
  MessageSquare, Globe, Heart
} from 'lucide-react';

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, userRole, toggleRole } = useUser();

  const [preferences, setPreferences] = useState({
    smoking: false,
    vape: false,
    iqos: false,
    pets: false,
    disabledFriendly: false,
    chat: 'any'
  });

  const [notifications, setNotifications] = useState({
    emailMatches: true,
    chatMessages: true,
    marketing: false
  });

  useEffect(() => {
    if (!user) {
      navigate('/find-ride');
      return;
    }

    // Įkrauname numatytuosius nustatymus iš localStorage
    const savedPrefs = localStorage.getItem('weep_default_preferences');
    if (savedPrefs) {
      try { setPreferences(JSON.parse(savedPrefs)); } catch (e) {}
    }

    const savedNotifs = localStorage.getItem('weep_notification_settings');
    if (savedNotifs) {
      try { setNotifications(JSON.parse(savedNotifs)); } catch (e) {}
    }
  }, [user, navigate]);

  const handleSavePrefs = (key, value) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    localStorage.setItem('weep_default_preferences', JSON.stringify(updated));
    toast({ title: 'Nustatymai išsaugoti', description: 'Kelionės nuostatos atnaujintos.', duration: 2000 });
  };

  const handleSaveNotifs = (key, value) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    localStorage.setItem('weep_notification_settings', JSON.stringify(updated));
    toast({ title: 'Nustatymai išsaugoti', description: 'Pranešimų nustatymai atnaujintos.', duration: 2000 });
  };

  const handleClearHistory = () => {
    localStorage.removeItem('weep_recent_searches');
    toast({ title: 'Istorija išvalyta', description: 'Paieškos pasiūlymų istorija sėkmingai pašalinta.' });
  };

  return (
    <>
      <Helmet>
        <title>Nustatymai - Weep</title>
      </Helmet>
      <MainLayout>
        <div className="max-w-2xl mx-auto px-4 md:px-6 py-6 pb-24">
          {/* Viršutinė juosta */}
          <div className="flex items-center gap-3 mb-8">
            <Button variant="ghost" size="icon" onClick={() => navigate('/profile')} className="rounded-full">
              <ArrowLeft className="w-6 h-6" />
            </Button>
            <h1 className="text-2xl font-bold text-[#1C1C1C]">Settings</h1>
          </div>

          <div className="space-y-6">
            
            {/* Vaidmens pasirinkimas */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
            >
              <h3 className="font-bold text-lg mb-4 text-[#1C1C1C] flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#FFD43B]" /> Numatytasis vaidmuo
              </h3>
              <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                <div>
                  <p className="font-bold text-[#1C1C1C] capitalize">{userRole === 'passenger' ? 'Keleivis' : 'Vairuotojas'}</p>
                  <p className="text-xs text-gray-500">Pakeisti numatytąjį vaidmenį aplikacijoje</p>
                </div>
                <Button 
                  onClick={() => {
                    toggleRole();
                    toast({ title: 'Režimas pakeistas!', description: `Dabar jūsų vaidmuo: ${userRole === 'passenger' ? 'Vairuotojas' : 'Keleivis'}` });
                  }}
                  className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full font-bold px-5"
                >
                  Keisti
                </Button>
              </div>
            </motion.div>

            {/* Kelionės nuostatos (Travel Defaults) */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
            >
              <h3 className="font-bold text-lg mb-4 text-[#1C1C1C] flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#FFD43B]" /> Kelionės nuostatos
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="settings-smoking" 
                    checked={preferences.smoking} 
                    onCheckedChange={(c) => handleSavePrefs('smoking', c)} 
                  />
                  <Label htmlFor="settings-smoking" className="cursor-pointer text-sm font-medium">Rūkymas leidžiamas</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="settings-vape" 
                    checked={preferences.vape} 
                    onCheckedChange={(c) => handleSavePrefs('vape', c)} 
                  />
                  <Label htmlFor="settings-vape" className="cursor-pointer text-sm font-medium">Vaping leidžiamas</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="settings-pets" 
                    checked={preferences.pets} 
                    onCheckedChange={(c) => handleSavePrefs('pets', c)} 
                  />
                  <Label htmlFor="settings-pets" className="cursor-pointer text-sm font-medium">Priimami gyvūnai</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="settings-disabled" 
                    checked={preferences.disabledFriendly} 
                    onCheckedChange={(c) => handleSavePrefs('disabledFriendly', c)} 
                  />
                  <Label htmlFor="settings-disabled" className="cursor-pointer text-sm font-medium">Pritaikyta neįgaliesiems</Label>
                </div>
              </div>

              <div className="space-y-2 mt-4 pt-4 border-t border-gray-100">
                <Label className="font-bold flex items-center gap-2 text-sm text-gray-700">
                  <MessageSquare className="w-4 h-4 text-gray-400" /> Pokalbių stilius
                </Label>
                <Select 
                  value={preferences.chat} 
                  onValueChange={(v) => handleSavePrefs('chat', v)}
                >
                  <SelectTrigger className="w-full bg-gray-50 rounded-xl h-11 border-none">
                    <SelectValue placeholder="Pasirinkti pokalbių stilių..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quiet">Rami kelionė</SelectItem>
                    <SelectItem value="chatty">Mėgstu pabendrauti</SelectItem>
                    <SelectItem value="any">Neturiu nuostatos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </motion.div>

            {/* Pranešimai */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
            >
              <h3 className="font-bold text-lg mb-4 text-[#1C1C1C] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#FFD43B]" /> Pranešimai
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="settings-email" className="font-bold cursor-pointer">El. pašto pranešimai</Label>
                    <p className="text-xs text-gray-500">Pranešti el. paštu, kai randama jūsų kelionės užklausa</p>
                  </div>
                  <Checkbox 
                    id="settings-email" 
                    checked={notifications.emailMatches} 
                    onCheckedChange={(c) => handleSaveNotifs('emailMatches', c)} 
                  />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div>
                    <Label htmlFor="settings-chat" className="font-bold cursor-pointer">Pokalbių žinutės</Label>
                    <p className="text-xs text-gray-500">Gauti pranešimus apie naujas žinutes</p>
                  </div>
                  <Checkbox 
                    id="settings-chat" 
                    checked={notifications.chatMessages} 
                    onCheckedChange={(c) => handleSaveNotifs('chatMessages', c)} 
                  />
                </div>
              </div>
            </motion.div>

            {/* Duomenų saugumas */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
            >
              <h3 className="font-bold text-lg mb-4 text-red-600 flex items-center gap-2">
                <Shield className="w-5 h-5 text-red-500" /> Duomenų saugumas
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-[#1C1C1C]">Išvalyti paieškos istoriją</p>
                    <p className="text-xs text-gray-500">Pašalinti neseniai ieškotus miestus</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    onClick={handleClearHistory}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full font-bold"
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Išvalyti
                  </Button>
                </div>
              </div>
            </motion.div>
            
          </div>
        </div>
      </MainLayout>
    </>
  );
};

export default Settings;