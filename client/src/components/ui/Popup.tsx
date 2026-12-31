import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck } from 'lucide-react';
import { Button } from './Button';

export interface PopupProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  contentLabel?: string;
  contentValue?: string;
}

export const Popup: React.FC<PopupProps> = ({ 
  isOpen, 
  onClose, 
  title = "ACCESS GRANTED", 
  subtitle, 
  contentLabel = "Access Key", 
  contentValue 
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="responsive-modal relative w-full max-w-lg bg-dark-800 border border-amber-500/50 rounded-xl shadow-[0_0_50px_rgba(245,158,11,0.15)] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-amber-600/10 px-6 py-4 flex items-center gap-3 border-b border-amber-500/30">
              <ShieldCheck className="text-amber-500" size={28} />
              <h2 className="text-xl font-black text-amber-500 tracking-widest uppercase glow-text">
                {title}
              </h2>
            </div>
            
            {/* Body */}
            <div className="p-5 sm:p-8 flex flex-col items-center text-center space-y-6">
              {subtitle && (
                <p className="text-gray-300 text-lg font-medium leading-relaxed">
                  {subtitle}
                </p>
              )}
              
              {contentValue && (
                <div className="w-full bg-dark-900 border border-dark-700 p-6 rounded-lg text-center">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">{contentLabel}</span>
                  <div className="font-mono text-3xl font-black text-white glow-text select-all">
                    {contentValue}
                  </div>
                </div>
              )}
              
              <p className="text-xs text-gray-500 uppercase tracking-widest pt-4">
                Record this signal locally. Do not lose it.
              </p>
            </div>
            
            {/* Footer */}
            <div className="bg-dark-900/50 px-6 py-4 flex justify-end border-t border-dark-700">
              <Button onClick={onClose} variant="primary" className="gap-2">
                <X size={16} /> Acknowledge & Close
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
