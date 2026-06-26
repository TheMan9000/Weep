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
  const location = useLocation();
  const { toast } = useToast();
  const { user, userRole, setUserRole, toggleRole, logout, loading: authLoading } = useUser(); 
  
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('about'); // 'about' | 'cars' | 'preferences' | 'settings'

  const [profile, setProfile] = useState({
    full_name: '',
    phone: '',
    bio: '',
    role: 'passenger',
    avatar_url: ''
  });

  // Automobilių būsenos valdymas (CRUD)
  const [cars, setCars] = useState([]);
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [editingCarId, setEditingCarId] = useState(null); 
  const [newCar, setNewCar] = useState({
    brand: '',
    model: '',
    year: '',
    photo: ''
  });

  // Numatytasis automobilio paveikslėlis
  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";

  // Kelionės Vibe nuostatos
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
    bank_transfer: false
  });

  // Pranešimai
  const [notifications, setNotifications] = useState({
    emailMatches: true,
    chatMessages: true
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/find-ride');
    }
  }, [authLoading, user, navigate]);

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

        // 1. Užkrauname profilio duomenis iš Supabase
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
           console.error('Error fetching profile:', error);
        }

        if (data) {
          const dbRole = data.role || 'passenger';
          setProfile({
            full_name: data.full_name || '',
            phone: data.phone || '',
            bio: data.bio || '',
            role: dbRole,
            avatar_url: data.avatar_url
          });
          setUserRole(dbRole);
        }

        // 2. Užkrauname automobilius iš localStorage
        const savedCars = localStorage.getItem(`weep_user_cars_${user.id}`);
        if (savedCars) {
          setCars(JSON.parse(savedCars));
        }

        // 3. Užkrauname kelionių preferencus iš localStorage
        const savedPrefs = localStorage.getItem('weep_default_preferences');
        if (savedPrefs) {
          setPreferences(JSON.parse(savedPrefs));
        }

        // 4. Užkrauname pranešimų nustatymus iš localStorage
        const savedNotifs = localStorage.getItem('weep_notification_settings');
        if (savedNotifs) {
          setNotifications(JSON.parse(savedNotifs));
        }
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
      
      const updates = {
        id: user.id,
        full_name: profile.full_name,
        phone: profile.phone,
        bio: profile.bio,
        role: profile.role,
        updated_at: new Date(),
      };

      const { error } = await supabase
        .from('profiles')
        .upsert(updates);

      if (error) throw error;
      
      toast({ title: "Atnaujinta", description: "Profilis sėkmingai išsaugotas!" });
      setIsEditing(false);
      
    } catch (error) {
      console.error("Save Error:", error);
      toast({ variant: "destructive", title: "Klaida", description: error.message });
    } finally {
      setSaving(false);
    }
  };

  // Numatytosios rolės keitimas (Vaidmens pasirinkimas)
  const handleToggleRole = async () => {
    const newRole = userRole === 'passenger' ? 'driver' : 'passenger';
    
    toggleRole();
    setProfile(prev => ({ ...prev, role: newRole }));

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', user.id);

      if (error) throw error;

      toast({ 
        title: 'Vaidmuo pakeistas!', 
        description: `Numatytasis vaidmuo sėkmingai pakeistas į: ${newRole === 'passenger' ? 'Keleivis' : 'Vairuotojas'}` 
      });
    } catch (err) {
      console.error("Nepavyko išsaugoti vaidmens duomenų bazėje:", err);
      toast({ variant: "destructive", title: "Klaida", description: "Nepavyko išsaugoti vaidmens duomenų bazėje." });
    }
  };

  // Išmanus failo apdorojimas (Nuotraukos suspaudimas tiesiai naršyklėje)
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ variant: "destructive", title: "Klaidingas failas", description: "Pasirinkite paveikslėlio formato failą (PNG, JPG)." });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Suspaudžiame nuotrauką naudodami Canvas
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 300;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Konvertuojame į JPEG su 0.7 kokybės kompresija
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        setNewCar(prev => ({ ...prev, photo: compressedBase64 }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Automobilio išsaugojimas (CRUD)
  const handleCarSubmit = (e) => {
    e.preventDefault();
    if (!newCar.brand || !newCar.model) {
      toast({ variant: "destructive", title: "Trūksta duomenų", description: "Automobilio markė ir modelis yra privalomi laukai." });
      return;
    }

    let updatedCars;

    if (editingCarId) {
      // REDAGAVIMAS (Update)
      updatedCars = cars.map(c => c.id === editingCarId ? { ...c, ...newCar } : c);
      toast({ title: "Atnaujinta!", description: "Automobilio informacija sėkmingai atnaujinta." });
    } else {
      // PRIDĖJIMAS (Create)
      if (cars.length >= 3) {
        toast({ variant: "destructive", title: "Viršytas limitas", description: "Sistemoje galite turėti daugiausiai 3 automobilius." });
        return;
      }
      updatedCars = [...cars, { ...newCar, id: Date.now().toString() }];
      toast({ title: "Automobilis pridėtas!", description: "Dabar galėsite jį pasirinkti siūlydami keliones." });
    }

    setCars(updatedCars);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updatedCars));
    
    // Reset būsenos
    setNewCar({ brand: '', model: '', year: '', photo: '' });
    setIsAddingCar(false);
    setEditingCarId(null);
  };

  // Automobilio redagavimo režimo paleidimas
  const handleEditCarClick = (car) => {
    setNewCar({
      brand: car.brand,
      model: car.model,
      year: car.year || '',
      photo: car.photo || ''
    });
    setEditingCarId(car.id);
    setIsAddingCar(true);
  };

  // Automobilio ištrynimas (Delete)
  const handleDeleteCar = (carId) => {
    const updatedCars = cars.filter(c => c.id !== carId);
    setCars(updatedCars);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updatedCars));
    toast({ title: "Automobilis pašalintas." });
  };

  // Preferencų atnaujinimas
  const handlePreferenceChange = (key, value) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    localStorage.setItem('weep_default_preferences', JSON.stringify(updated));
    toast({ title: "Nustatymai išsaugoti", description: "Kelionės vibe nuostatos atnaujintos sėkmingai." });
  };

  // Pranešimų atnaujinimas
  const handleSaveNotifs = (key, value) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    localStorage.setItem('weep_notification_settings', JSON.stringify(updated));
    toast({ title: 'Nustatymai išsaugoti', description: 'Pranešimų nustatymai atnaujinti.', duration: 2000 });
  };

  // Istorijos valymas
  const handleClearHistory = () => {
    localStorage.removeItem('weep_recent_searches');
    toast({ title: 'Istorija išvalyta', description: 'Paieškos pasiūlymų istorija sėkmingai pašalinta.' });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/find-ride');
  };

  if (authLoading || (profileLoading && user)) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F2F2F2]">
            <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]" />
        </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <Helmet>
        <title>Mano Profilis - Weep</title>
      </Helmet>
      <MainLayout>
        <div className="min-h-screen bg-[#F2F2F2] pb-24">
          
          {/* Viršutinė profilio kortelė */}
          <div className="bg-[#FFD43B] px-6 py-8 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white border-2 border-white shadow-md flex items-center justify-center text-xl font-bold text-gray-500 overflow-hidden">
                 {profile.full_name ? profile.full_name[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U')}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#1C1C1C] leading-tight">Mano Profilis</h1>
                <p className="text-xs text-[#1C1C1C]/75">{user.email}</p>
              </div>
            </div>
            <button onClick={() => setActiveSubTab('settings')} className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors">
              <SettingsIcon className="w-6 h-6 text-[#1C1C1C]" />
            </button>
          </div>

          <div className="max-w-3xl mx-auto px-4 md:px-6 mt-6">
            
            {/* Sub-navigacijos juosta */}
            <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-2xl shadow-sm border border-gray-100 mb-6">
              <button 
                onClick={() => setActiveSubTab('about')}
                className={`py-3 text-xs font-bold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all ${activeSubTab === 'about' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <User className="w-4 h-4 shrink-0" /> <span className="hidden xs:inline">Profilis</span>
              </button>
              <button 
                onClick={() => setActiveSubTab('cars')}
                className={`py-3 text-xs font-bold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all ${activeSubTab === 'cars' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <Car className="w-4 h-4 shrink-0" /> <span className="hidden xs:inline">Auto</span>
              </button>
              <button 
                onClick={() => setActiveSubTab('preferences')}
                className={`py-3 text-xs font-bold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all ${activeSubTab === 'preferences' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <Sparkles className="w-4 h-4 shrink-0" /> <span className="hidden xs:inline">Nuostatos</span>
              </button>
              <button 
                onClick={() => setActiveSubTab('settings')}
                className={`py-3 text-xs font-bold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all ${activeSubTab === 'settings' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <SettingsIcon className="w-4 h-4 shrink-0" /> <span className="hidden xs:inline">Nustatymai</span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              {/* SKIRTUKAS 1: APIE MANE */}
              {activeSubTab === 'about' && (
                <motion.div
                  key="about-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    {isEditing ? (
                      <div className="space-y-4 text-left">
                        <div>
                           <label className="text-xs font-bold text-gray-500 ml-2">Vardas, Pavardė</label>
                           <Input 
                             value={profile.full_name} 
                             onChange={(e) => setProfile({...profile, full_name: e.target.value})}
                             className="rounded-xl mt-1 h-12 bg-gray-50/50 border-none"
                           />
                        </div>
                        <div>
                           <label className="text-xs font-bold text-gray-500 ml-2">Telefono numeris</label>
                           <Input 
                             value={profile.phone} 
                             onChange={(e) => setProfile({...profile, phone: e.target.value})}
                             className="rounded-xl mt-1 h-12 bg-gray-50/50 border-none"
                             placeholder="+370..."
                           />
                        </div>
                        <div>
                           <label className="text-xs font-bold text-gray-500 ml-2">Aprašymas / biografija</label>
                           <Textarea 
                             value={profile.bio} 
                             onChange={(e) => setProfile({...profile, bio: e.target.value})}
                             className="rounded-xl mt-1 bg-gray-50/50 border-none"
                             placeholder="Papasakokite kitiems pakeleiviams šiek tiek apie save..."
                             rows={4}
                           />
                        </div>
                        <div className="flex gap-2 pt-2">
                           <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1 rounded-full h-12">Atšaukti</Button>
                           <Button onClick={updateProfile} disabled={saving} className="flex-1 bg-[#1C1C1C] text-white rounded-full h-12 font-bold">
                              {saving ? 'Išsaugoma...' : 'Išsaugoti'}
                           </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-2xl font-bold text-[#1C1C1C] mb-1">{profile.full_name || 'Nenurodytas vardas'}</h2>
                        {profile.bio ? (
                            <div className="mt-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                <p className="text-sm text-gray-600 leading-relaxed italic">"{profile.bio}"</p>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-400 mt-2 italic">Nesate pateikęs jokio trumpo prisistatymo.</p>
                        )}

                        <hr className="my-6 border-gray-100" />

                        <div className="space-y-4">
                           <div className="flex justify-between items-center bg-gray-50/50 p-3 rounded-xl">
                              <span className="text-sm font-semibold text-gray-500">Mano vaidmuo aplikacijoje</span>
                              <span className={`rounded-full px-3 py-1 text-xs font-bold ${profile.role === 'passenger' ? 'bg-blue-50 text-blue-700' : 'bg-black text-white'}`}>
                                {profile.role ? profile.role.toUpperCase() : 'PASSENGER'}
                              </span>
                           </div>
                           <div className="flex justify-between items-center bg-gray-50/50 p-3 rounded-xl">
                              <span className="text-sm font-semibold text-gray-500">El. paštas</span>
                              <span className="text-sm text-gray-700 font-semibold">{user.email}</span>
                           </div>
                           {profile.phone && (
                             <div className="flex justify-between items-center bg-gray-50/50 p-3 rounded-xl">
                                <span className="text-sm font-semibold text-gray-500">Telefono numeris</span>
                                <span className="text-sm text-gray-700 font-semibold">{profile.phone}</span>
                             </div>
                           )}
                        </div>

                        <Button
                          onClick={() => setIsEditing(true)}
                          className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-12 font-bold mt-6 shadow-sm"
                        >
                          Redaguoti duomenis
                        </Button>
                      </>
                    )}
                  </div>

                  {/* Verifikacijos statusas */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-[#1C1C1C] mb-4">Profilio patvirtinimai</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between bg-gray-50/50 p-3 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <Mail className="w-5 h-5 text-green-600" />
                          <span className="text-sm font-semibold text-gray-700">El. paštas patvirtintas</span>
                        </div>
                        <CheckCircle className="w-5 h-5 text-green-600 fill-green-50" />
                      </div>

                      <div className="flex items-center justify-between bg-gray-50/50 p-3 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <Phone className="w-5 h-5 text-gray-400" />
                          <span className="text-sm font-semibold text-gray-700">Telefono numeris</span>
                        </div>
                        {profile.phone ? (
                          <CheckCircle className="w-5 h-5 text-green-600 fill-green-50" />
                        ) : (
                          <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded-full uppercase">Nepatvirtinta</span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SKIRTUKAS 2: MANO AUTOMOBILIAI */}
              {activeSubTab === 'cars' && (
                <motion.div
                  key="cars-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Pridėti / Redaguoti automobilį forma */}
                  {isAddingCar ? (
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-lg">{editingCarId ? 'Redaguoti automobilį' : 'Pridėti automobilį'}</h3>
                        <button onClick={() => { setIsAddingCar(false); setEditingCarId(null); setNewCar({ brand: '', model: '', year: '', photo: '' }); }} className="p-1 hover:bg-gray-100 rounded-full"><X className="w-5 h-5"/></button>
                      </div>
                      <form onSubmit={handleCarSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Markė *</Label>
                            <Input value={newCar.brand} onChange={e => setNewCar({...newCar, brand: e.target.value})} placeholder="E.g. Toyota" className="bg-gray-50 border-none mt-1 h-11" required />
                          </div>
                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Modelis *</Label>
                            <Input value={newCar.model} onChange={e => setNewCar({...newCar, model: e.target.value})} placeholder="E.g. Prius" className="bg-gray-50 border-none mt-1 h-11" required />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Gamybos metai</Label>
                            <Input type="number" value={newCar.year} onChange={e => setNewCar({...newCar, year: e.target.value})} placeholder="2018" className="bg-gray-50 border-none mt-1 h-11" />
                          </div>
                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Nuotrauka</Label>
                            <div className="flex items-center gap-3 mt-1.5">
                               <input 
                                 type="file" 
                                 accept="image/*" 
                                 onChange={handleFileChange} 
                                 id="car-image-upload" 
                                 className="hidden" 
                               />
                               <label 
                                 htmlFor="car-image-upload" 
                                 className="flex items-center justify-center gap-2 h-11 px-4 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 text-xs font-bold text-gray-500 transition-colors"
                               >
                                  <Upload className="w-4 h-4" /> Įkelti nuotrauką
                               </label>
                               {newCar.photo && (
                                 <div className="relative">
                                    <img src={newCar.photo} alt="Preview" className="w-12 h-12 rounded-xl object-cover border" />
                                    <button 
                                      type="button" 
                                      onClick={() => setNewCar(prev => ({ ...prev, photo: '' }))} 
                                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5"
                                    >
                                       <X className="w-3 h-3" />
                                    </button>
                                 </div>
                               )}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-4">
                          <Button type="button" variant="outline" onClick={() => { setIsAddingCar(false); setEditingCarId(null); setNewCar({ brand: '', model: '', year: '', photo: '' }); }} className="flex-1 rounded-full h-12">Atšaukti</Button>
                          <Button type="submit" className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-12 font-bold">Išsaugoti</Button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    // Pridėjimo mygtuką slepiame, jei jau pasiektas 3 mašinų limitas
                    cars.length < 3 ? (
                      <div className="flex justify-end">
                        <Button onClick={() => setIsAddingCar(true)} className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-full font-bold px-5">
                          <Plus className="w-4 h-4 mr-2" /> Pridėti automobilį
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-amber-600 bg-amber-50 p-3 rounded-xl font-medium text-center">Pasiektas maksimalus automobilių skaičius (3). Norėdami pridėti kitą, pirmiausia pašalinkite esamą.</p>
                    )
                  )}

                  {/* Automobilių sąrašas */}
                  <div className="space-y-4">
                    {cars.length === 0 ? (
                      <div className="bg-white rounded-3xl p-10 text-center border border-dashed border-gray-200">
                        <Car className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="font-bold text-gray-700">Neturite pridėtų automobilių</h3>
                        <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">Vairuotojams rekomenduojama pridėti automobilį, kad keleiviams būtų lengviau jus atpažinti.</p>
                      </div>
                    ) : (
                      cars.map(car => (
                        <div key={car.id} className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col xs:flex-row justify-between items-start xs:items-center gap-4 transition-all">
                          <div className="flex items-center gap-4">
                            <img 
                              src={car.photo || defaultCarPhoto} 
                              alt={`${car.brand} ${car.model}`} 
                              className="w-20 h-14 rounded-2xl object-cover border border-gray-100 shadow-sm"
                            />
                            <div>
                              <h4 className="font-bold text-lg text-gray-800 leading-tight">{car.brand} {car.model}</h4>
                              <p className="text-xs text-gray-500 mt-1">
                                {car.year && `${car.year} m.`}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2 w-full xs:w-auto">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleEditCarClick(car)}
                              className="flex-1 xs:flex-none rounded-full text-xs h-9 border-gray-200"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-1" /> Redaguoti
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDeleteCar(car.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full h-9 w-9"
                            >
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {/* SKIRTUKAS 3: KELIONIŲ NUOSTATOS (VIBE) */}
              {activeSubTab === 'preferences' && (
                <motion.div
                  key="preferences-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-6">
                    <h3 className="font-bold text-lg text-[#1C1C1C] border-b pb-3 border-gray-50 flex items-center gap-2">
                       <Heart className="w-5 h-5 text-red-500" /> Numatytasis mano kelionių vibe
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PREFERENCE_OPTIONS.map(pref => (
                        <div 
                          key={pref.id}
                          onClick={(e) => {
                            // Užkertamas kelias infinite loop jei profilyje atsirastų HTML form elementų
                            if (e.target.closest('button[role="checkbox"]') || e.target.tagName === 'INPUT') {
                              return;
                            }
                            handlePreferenceChange(pref.id, !preferences[pref.id]);
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                            preferences[pref.id] 
                              ? 'border-[#FFD43B] bg-yellow-50/10' 
                              : 'border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          <div className="text-left select-none">
                            <p className="font-bold text-sm text-[#1C1C1C]">{pref.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5">{pref.desc}</p>
                          </div>
                          <Checkbox 
                            id={pref.id} 
                            checked={preferences[pref.id]} 
                            onCheckedChange={(c) => handlePreferenceChange(pref.id, !!c)} 
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SKIRTUKAS 4: BENDRI NUSTATYMAI (Settings) */}
              {activeSubTab === 'settings' && (
                <motion.div
                  key="settings-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Numatytasis vaidmuo (Vaidmens pasirinkimas) */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    <h3 className="font-bold text-lg mb-4 text-[#1C1C1C] flex items-center gap-2">
                      <Globe className="w-5 h-5 text-[#FFD43B]" /> Numatytasis vaidmuo
                    </h3>
                    <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                      <div>
                        <p className="font-bold text-[#1C1C1C] capitalize">{userRole === 'passenger' ? 'Keleivis' : 'Vairuotojas'}</p>
                        <p className="text-xs text-gray-500">Pakeisti numatytąjį vaidmenį aplikacijoje</p>
                      </div>
                      <Button 
                        onClick={handleToggleRole}
                        className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full font-bold px-5"
                      >
                        Keisti
                      </Button>
                    </div>
                  </div>

                  {/* Pranešimų valdymas */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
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
                  </div>

                  {/* Paieškos istorijos valymas */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full mt-6 bg-white text-red-600 border-red-100 hover:bg-red-50 rounded-full h-12 font-bold shadow-sm"
            >
              Atsijungti iš paskyros
            </Button>
          </div>

          <BottomNav active="profile" />
        </div>
      </MainLayout>
    </>
  );
};

export default Profile;