import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import BottomNav from '@/components/BottomNav';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { supabase } from '@/lib/supabase';
import { Settings, CheckCircle, Mail, Phone, Briefcase, Loader2 } from 'lucide-react';

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, logout, loading: authLoading, openLoginModal } = useUser(); 
  
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Profile State
  const [profile, setProfile] = useState({
    full_name: '',
    phone: '',
    bio: '',
    role: 'passenger',
    avatar_url: ''
  });

  // 1. Safety Redirect: If user is not logged in, go to Find Ride
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/find-ride');
      // Optional: openLoginModal(); // Uncomment if you want the login popup to appear immediately
    }
  }, [authLoading, user, navigate]);

  // 2. Fetch Profile Data
  useEffect(() => {
    const getProfile = async () => {
      try {
        setProfileLoading(true);
        if (!user) return; 

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
           console.error('Error fetching profile:', error);
        }

        if (data) {
          setProfile({
            full_name: data.full_name || '',
            phone: data.phone || '',
            bio: data.bio || '',
            role: data.role || 'passenger',
            avatar_url: data.avatar_url
          });
        }
      } catch (error) {
        console.error('Unexpected error:', error);
      } finally {
        setProfileLoading(false);
      }
    };

    if (user) {
        getProfile();
    }
  }, [user]);

  // 3. Update Profile Function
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
      
      toast({ title: "Success", description: "Profile updated!" });
      setIsEditing(false);
      
    } catch (error) {
      console.error("Save Error:", error);
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    // Redirect to Find Ride instead of Login page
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
        <title>Profile - Weep</title>
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-24">
        <div className="bg-[#FFD43B] px-6 py-6 flex items-center justify-between shadow-md">
          <h1 className="text-2xl font-bold text-[#1C1C1C]">Profile</h1>
          <button onClick={() => navigate('/settings')}>
            <Settings className="w-6 h-6 text-[#1C1C1C]" />
          </button>
        </div>

        <div className="px-6 mt-6 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-6 shadow-md text-center"
          >
            <div className="w-24 h-24 rounded-full bg-gray-200 mx-auto mb-4 border-4 border-[#FFD43B] flex items-center justify-center text-2xl font-bold text-gray-500">
               {profile.full_name ? profile.full_name[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U')}
            </div>

            {isEditing ? (
              <div className="space-y-4 text-left">
                <div>
                   <label className="text-xs font-bold text-gray-500 ml-2">Full Name</label>
                   <Input 
                     value={profile.full_name} 
                     onChange={(e) => setProfile({...profile, full_name: e.target.value})}
                     className="rounded-xl"
                   />
                </div>
                <div>
                   <label className="text-xs font-bold text-gray-500 ml-2">Phone Number</label>
                   <Input 
                     value={profile.phone} 
                     onChange={(e) => setProfile({...profile, phone: e.target.value})}
                     className="rounded-xl"
                     placeholder="+370..."
                   />
                </div>
                <div>
                   <label className="text-xs font-bold text-gray-500 ml-2">Occupation / Bio</label>
                   <Textarea 
                     value={profile.bio} 
                     onChange={(e) => setProfile({...profile, bio: e.target.value})}
                     className="rounded-xl"
                     placeholder="Tell us about yourself..."
                   />
                </div>
                <div className="flex gap-2 pt-2">
                   <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1 rounded-full">Cancel</Button>
                   <Button onClick={updateProfile} disabled={saving} className="flex-1 bg-[#1C1C1C] text-white rounded-full">
                      {saving ? 'Saving...' : 'Save Changes'}
                   </Button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-[#1C1C1C] mb-1">{profile.full_name || 'No Name Set'}</h2>
                {profile.bio && (
                    <div className="flex items-center justify-center gap-2 text-[#1C1C1C]/60 mb-2">
                        <Briefcase className="w-4 h-4" />
                        <p className="text-sm font-medium">{profile.bio}</p>
                    </div>
                )}
                <p className="text-sm text-[#1C1C1C]/60 mb-6">{user.email}</p>

                <div className="bg-gray-50 rounded-2xl p-4 mb-6 flex justify-between items-center">
                   <span className="font-semibold text-sm">Role</span>
                   <span className={`rounded-full px-4 py-1 text-sm font-bold ${profile.role === 'passenger' ? 'bg-blue-100 text-blue-700' : 'bg-[#1C1C1C] text-white'}`}>
                     {profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Passenger'}
                   </span>
                </div>

                <Button
                  onClick={() => setIsEditing(true)}
                  className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-12 font-semibold"
                >
                  Edit Profile
                </Button>
              </>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-3xl p-6 shadow-md"
          >
            <h3 className="text-lg font-bold text-[#1C1C1C] mb-4">Verification Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[#1C1C1C]/60" />
                  <span className="text-[#1C1C1C]">Email</span>
                </div>
                <CheckCircle className="w-5 h-5 text-green-600 fill-green-600" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#1C1C1C]/60" />
                  <span className="text-[#1C1C1C]">Phone</span>
                </div>
                {profile.phone ? (
                  <CheckCircle className="w-5 h-5 text-green-600 fill-green-600" />
                ) : (
                  <span className="text-sm text-[#1C1C1C]/40">Add phone</span>
                )}
              </div>
            </div>
          </motion.div>

          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full bg-white text-red-600 border-red-100 hover:bg-red-50 rounded-full h-12 font-semibold shadow-sm"
          >
            Log Out
          </Button>
        </div>

        <BottomNav active="profile" />
      </div>
    </>
  );
};

export default Profile;