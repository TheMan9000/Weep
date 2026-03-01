import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Car, MessageCircle, HeartHandshake as Handshake } from 'lucide-react';

const slides = [
  {
    icon: Car,
    title: 'Find or offer a ride easily.',
    description: 'Connect with drivers and passengers heading your way'
  },
  {
    icon: MessageCircle,
    title: 'Chat before you travel.',
    description: 'Message directly to confirm details and build trust'
  },
  {
    icon: Handshake,
    title: 'Share costs, not stress.',
    description: 'Split fuel costs fairly and travel together'
  }
];

const Onboarding = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      // Navigate to main app instead of login page
      navigate('/find-ride');
    }
  };

  const handleSkip = () => {
    // Navigate to main app instead of login page
    navigate('/find-ride');
  };

  return (
    <>
      <Helmet>
        <title>Welcome to Weep</title>
        <meta name="description" content="Learn how Weep makes carpooling simple and trustworthy" />
      </Helmet>
      <div className="min-h-screen bg-[#FFD43B] flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="text-center max-w-md"
            >
              {React.createElement(slides[currentSlide].icon, {
                className: "w-32 h-32 mx-auto mb-8 text-[#1C1C1C]",
                strokeWidth: 1.5
              })}
              <h2 className="text-3xl font-bold text-[#1C1C1C] mb-4">
                {slides[currentSlide].title}
              </h2>
              <p className="text-lg text-[#1C1C1C]/80">
                {slides[currentSlide].description}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex gap-2 mt-12">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentSlide ? 'w-8 bg-[#1C1C1C]' : 'w-2 bg-[#1C1C1C]/30'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="px-6 pb-8 space-y-3">
          <Button
            onClick={handleNext}
            className="w-full bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-14 text-lg font-semibold shadow-lg"
          >
            {currentSlide === slides.length - 1 ? "Let's Start" : 'Next'}
          </Button>
          {currentSlide < slides.length - 1 && (
            <Button
              onClick={handleSkip}
              variant="ghost"
              className="w-full text-[#1C1C1C] hover:bg-[#1C1C1C]/10 rounded-full h-14 text-lg"
            >
              Skip
            </Button>
          )}
        </div>
      </div>
    </>
  );
};

export default Onboarding;