import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import BottomNav from '@/components/BottomNav';
import MainLayout from '@/components/MainLayout';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { supabase } from '@/lib/supabase';
import { 
  Settings as SettingsIcon, CheckCircle, Mail, Phone, 
  Briefcase, Loader2, Car, User, Sparkles, Heart, Plus, Trash2, X,
  Edit2, Upload, Globe, Bell
} from 'lucide-react';

const PREFERENCE_OPTIONS = [
  { id: 'women_only', label: 'Tik moterys', desc: 'Kelionė skirta tik moterims' },
  { id: 'quiet_trip', label: 'Tyli kelionė', desc: 'Be pokalbių / ramus važiavimas' },
  { id: 'no_smoking', label: 'Nerūkoma', desc: 'Rūkyti draudžiama (smoke-free)' },
  { id: 'iqos_friendly', label: 'IQOS draugiška', desc: 'Leidžiama naudoti IQOS' },
  { id: 'kids_friendly', label: 'Tinka su vaikais', desc: 'Galima keliauti su nepilnamečiais' },
  { id: 'disabled_friendly', label: 'Pritaikyta neįgaliesiems', desc: 'Patogu neįgaliesiems (disabled-friendly)' },
  { id: 'pet_friendly', label: 'Galima su augintiniais', desc: 'Leidžiami gyvūnai (pet-friendly)' },
  { id: 'food_allowed', label: 'Galima valgyti / gerti', desc: 'Leidžiama užkąsti kelionės metu' },
  { id: 'luggage_space', label: 'Vieta bagažui', desc: 'Yra vietos didesniam bagažui' },
  { id: 'bank_transfer', label: 'Apmokėjimas pavedimu', desc: 'Apmokėjimo tipas' }
];

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, userRole, toggleRole, logout, loading, requireAuth } = useUser();
  const [profile, setProfile] = useState({ full_name: '', phone: '', bio: '', role: 'passenger' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('about');

  const [driverCars, setDriverCars] = useState([]);
  const [selectedCarId, setSelectedCarId] = useState('');
  const [cars, setCars] = useState([]);
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [editingCarId, setEditingCarId] = useState(null);
  const [newCar, setNewCar] = useState({ brand: '', model: '', year: '', photo: '' });

  const [preferences, setPreferences] = useState({
    women_only: false,
    quiet_trip: false,
    no_smoking: true,
    iqos_friendly: false,
    kids_friendly: false,
    disabled_friendly: false,
    pet_friendly: false,
    food_allowed: false,
    luggage_space: false,
    bank_transfer: false,
    autoAccept: false 
  });

  const [notifications, setNotifications] = useState({
    emailMatches: true,
    chatMessages: true
  });

  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";

  useEffect(() => {
    if (!loading && !user) {
      navigate('/find-ride');
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveSubTab(location.state.activeTab);
    }
  }, [location]);

  useEffect(() => {
    const getProfileAndDetails = async () => {
      try {
        setProfileLoading(true);
        if (!user) return; 

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (data) {
          setProfile({
            full_name: data.full_name || '',
            phone: data.phone || '',
            bio: data.bio || '',
            role: data.role || 'passenger',
            avatar_url: data.avatar_url
          });
        }

        const savedCars = localStorage.getItem(`weep_user_cars_${user.id}`);
        if (savedCars) setCars(JSON.parse(savedCars));

        const savedPrefs = localStorage.getItem('weep_default_preferences');
        if (savedPrefs) setPreferences(JSON.parse(savedPrefs));

        const savedNotifs = localStorage.getItem('weep_notification_settings');
        if (savedNotifs) setNotifications(JSON.parse(savedNotifs));

      } catch (error) {
        console.error('Unexpected error:', error);
      } finally {
        setProfileLoading(false);
      }
    };

    if (user) {
        getProfileAndDetails();
    }
  }, [user]);

  const updateProfile = async () => {
    if (!user) return;
    try {
      setSaving(true);
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          full_name: profile.full_name,
          phone: profile.phone,
          bio: profile.bio,
          role: profile.role,
          updated_at: new Date(),
        });
      if (error) throw error;
      toast({ title: "Atnaujinta", description: "Profilis išsaugotas!" });
      setIsEditing(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Klaida", description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRole = async () => {
    const newRole = userRole === 'passenger' ? 'driver' : 'passenger';
    toggleRole();
    setProfile(prev => ({ ...prev, role: newRole }));
    try {
      await supabase.from('profiles').update({ role: newRole }).eq('id', user.id);
      toast({ title: 'Vaidmuo pakeistas!', description: `Numatytasis vaidmuo pakeistas į: ${newRole}` });
    } catch (err) {}
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(img.width, 400);
        canvas.height = Math.min(img.height, 300);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewCar(prev => ({ ...prev, photo: canvas.toDataURL('image/jpeg', 0.7) }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCarSubmit = (e) => {
    e.preventDefault();
    let updatedCars;
    if (editingCarId) {
      updatedCars = cars.map(c => c.id === editingCarId ? { ...c, ...newCar } : c);
    } else {
      updatedCars = [...cars, { ...newCar, id: Date.now().toString() }];
    }
    setCars(updatedCars);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updatedCars));
    setNewCar({ brand: '', model: '', year: '', photo: '' });
    setIsAddingCar(false);
    setEditingCarId(null);
  };

  const handleEditCarClick = (car) => {
    setNewCar({ brand: car.brand, model: car.model, year: car.year || '', photo: car.photo || '' });
    setEditingCarId(car.id);
    setIsAddingCar(true);
  };

  const handleDeleteCar = (carId) => {
    const updated = cars.filter(c => c.id !== carId);
    setCars(updated);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updated));
  };

  const handlePreferenceChange = (key, value) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    localStorage.setItem('weep_default_preferences', JSON.stringify(updated));
    toast({ title: "Nustatymai išsaugoti" });
  };

  const handleSaveNotifs = (key, value) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    localStorage.setItem('weep_notification_settings', JSON.stringify(updated));
  };

  const handleClearHistory = () => {
    localStorage.removeItem('weep_recent_searches');
  };

  return (
    <>
      <Helmet><title>Mano Profilis - Weep</title></Helmet>
      <MainLayout>
        <div className="min-h-screen bg-[#F2F2F2] pb-24">
          <div className="bg-[#FFD43B] px-6 py-8 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white border-2 border-white flex items-center justify-center text-xl font-bold text-gray-500 overflow-hidden">
                 {profile.full_name ? profile.full_name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#1C1C1C]">Mano Profilis</h1>
                <p className="text-xs text-[#1C1C1C]/75">{user.email}</p>
              </div>
            </div>
          </div>

          <div className="max-w-3xl mx-auto px-4 md:px-6 mt-6">
            <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-2xl shadow-sm mb-6">
              <button onClick={() => setActiveSubTab('about')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'about' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><User className="w-4 h-4" /> About</button>
              <button onClick={() => setActiveSubTab('cars')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'cars' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><Car className="w-4 h-4" /> Auto</button>
              <button onClick={() => setActiveSubTab('preferences')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'preferences' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><Sparkles className="w-4 h-4" /> Vibe</button>
              <button onClick={() => setActiveSubTab('settings')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'settings' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><SettingsIcon className="w-4 h-4" /></button>
            </div>

            <AnimatePresence mode="wait">
              {activeSubTab === 'about' && (
                <motion.div key="about" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    {isEditing ? (
                      <div className="space-y-4">
                        <Input value={profile.full_name} onChange={(e) => setProfile({...profile, full_name: e.target.value})} className="rounded-xl h-12 bg-gray-50 border-none" />
                        <Input value={profile.phone} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="rounded-xl h-12 bg-gray-50 border-none" />
                        <Textarea value={profile.bio} onChange={(e) => setProfile({...profile, bio: e.target.value})} className="rounded-xl bg-gray-50 border-none" rows={4} />
                        <div className="flex gap-2">
                           <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1 rounded-full h-12">Atšaukti</Button>
                           <Button onClick={updateProfile} disabled={saving} className="flex-1 bg-[#1C1C1C] text-white rounded-full h-12 font-bold">{saving ? 'Išsaugoma...' : 'Išsaugoti'}</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-2xl font-bold mb-1">{profile.full_name || 'Nenurodytas vardas'}</h2>
                        <p className="text-sm text-gray-500 italic">"{profile.bio || 'Prisistatymo nėra.'}"</p>
                        <hr className="my-6" />
                        <Button onClick={() => setIsEditing(true)} className="w-full bg-[#FFD43B] text-[#1C1C1C] rounded-full h-12 font-bold shadow-sm">Redaguoti duomenis</Button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'cars' && (
                <motion.div key="cars" className="space-y-6">
                  {isAddingCar ? (
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                      <form onSubmit={handleCarSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <Input value={newCar.brand} onChange={e => setNewCar({...newCar, brand: e.target.value})} placeholder="Toyota" className="bg-gray-50 border-none h-11" required />
                          <Input value={newCar.model} onChange={e => setNewCar({...newCar, model: e.target.value})} placeholder="Prius" className="bg-gray-50 border-none h-11" required />
                        </div>
                        <Button type="submit" className="w-full h-12 bg-[#1C1C1C] text-white rounded-full">Save Car</Button>
                      </form>
                    </div>
                  ) : (
                    <Button onClick={() => setIsAddingCar(true)} className="w-full bg-white text-black border hover:bg-gray-50 rounded-full h-12"><Plus className="w-4 h-4 mr-2" /> Pridėti automobilį</Button>
                  )}

                  {cars.map(car => (
                    <div key={car.id} className="bg-white p-4 rounded-3xl shadow-sm border flex justify-between items-center gap-4">
                      <div>
                        <h4 className="font-bold">{car.brand} {car.model}</h4>
                        <p className="text-xs text-gray-400">{car.year}</p>
                      </div>
                      <Button variant="ghost" onClick={() => handleDeleteCar(car.id)} className="text-red-500"><Trash2 className="w-5 h-5" /></Button>
                    </div>
                  ))}
                </motion.div>
              )}

              {activeSubTab === 'preferences' && (
                <motion.div key="prefs" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-6">
                    <h3 className="font-bold text-lg border-b pb-3 flex items-center gap-2"><Heart className="w-5 h-5 text-red-500" /> Numatytasis mano kelionių vibe</h3>
                    
                    <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-2xl flex items-start gap-3 mb-6">
                       <Checkbox 
                         id="global-auto-accept" 
                         checked={preferences.autoAccept} 
                         onCheckedChange={(c) => handlePreferenceChange('autoAccept', !!c)} 
                         className="mt-1"
                       />
                       <div>
                          <Label htmlFor="global-auto-accept" className="font-bold text-sm text-yellow-900 cursor-pointer">Numatytasis "Looking for a Ride" priėmimas</Label>
                          <p className="text-[10px] text-yellow-700 mt-1">Automatiškai įjungti „Automatiškai priimti keleivius“ nustatymą kiekvienai naujai jūsų kuriamai kelionei.</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PREFERENCE_OPTIONS.map(pref => (
                        <div 
                          key={pref.id}
                          onClick={(e) => {
                            if (e.target.closest('button[role="checkbox"]') || e.target.tagName === 'INPUT') return;
                            handlePreferenceChange(pref.id, !preferences[pref.id]);
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${preferences[pref.id] ? 'border-[#FFD43B] bg-yellow-50/10' : 'border-gray-100'}`}
                        >
                          <div className="text-left select-none">
                            <p className="font-bold text-sm">{pref.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5">{pref.desc}</p>
                          </div>
                          <Checkbox id={pref.id} checked={preferences[pref.id]} onCheckedChange={(c) => handlePreferenceChange(pref.id, !!c)} />
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'settings' && (
                <motion.div key="settings" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border space-y-4">
                     <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                        <div>
                           <p className="font-bold">Aplikacijos vaidmuo ({userRole})</p>
                        </div>
                        <Button onClick={handleToggleRole} className="bg-black text-white rounded-full">Keisti</Button>
                     </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </MainLayout>
    </>
  );
};

export default Profile;