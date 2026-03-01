import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Mail, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false); // Toggle between Login and Sign Up

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let error;
      
      if (isSignUp) {
        // Handle Sign Up
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // This ensures the user comes back to the root url with the token
            emailRedirectTo: `${window.location.origin}/`, 
          },
        });
        error = signUpError;
        if (!error) {
          toast({
            title: 'Check your email',
            description: 'We sent you a verification link to complete your registration.',
          });
        }
      } else {
        // ... rest of login logic remains the same ...
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        error = signInError;
        if (!error) {
          toast({ title: 'Welcome back!', description: 'You are now logged in.' });
          navigate('/find-ride');
        }
      }

      if (error) throw error;

    } catch (error) {
      // ... catch block remains the same ...
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{isSignUp ? 'Sign Up' : 'Login'} - Weep</title>
      </Helmet>
      <div className="min-h-screen bg-[#FFD43B] flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white/10 backdrop-blur-sm p-8 rounded-3xl shadow-xl"
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[#1C1C1C] mb-2">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h1>
            <p className="text-[#1C1C1C]/70">
              {isSignUp ? 'Join the community' : 'Sign in to continue'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-full h-14 bg-white border-none shadow-sm text-base px-6"
              required
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-full h-14 bg-white border-none shadow-sm text-base px-6"
              required
              minLength={6}
            />

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-14 text-base font-semibold shadow-md mt-4"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isSignUp ? 'Sign Up' : 'Login')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-sm font-semibold text-[#1C1C1C] hover:underline"
            >
              {isSignUp ? 'Already have an account? Log in' : "Don't have an account? Sign up"}
            </button>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default Login;