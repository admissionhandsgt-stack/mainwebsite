"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Baby,
  Sparkles,
  BrainCircuit,
  Wind,
  Zap,
  Activity,
  Siren,
  Scissors,
  Bone,
  Eye,
  Ear,
  HeartPulse,
  ScanLine,
  Pill,
  Wand2,
  Microscope,
  Bug,
  FlaskConical,
  Atom,
  PersonStanding,
  Users,
  Shield,
  Stethoscope,
} from "lucide-react";
import { useCTA } from "@/hooks/useCTA";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

const specializations = {
  clinical: {
    label: "Clinical",
    gradient: "from-cyan-500 to-cyan-600",
    items: [
      { name: "General Medicine", icon: Heart, duration: "3 Years" },
      { name: "Pediatrics", icon: Baby, duration: "3 Years" },
      { name: "Dermatology", icon: Sparkles, duration: "3 Years" },
      { name: "Psychiatry", icon: BrainCircuit, duration: "3 Years" },
      { name: "Respiratory Medicine", icon: Wind, duration: "3 Years" },
      { name: "Radiotherapy", icon: Zap, duration: "3 Years" },
      { name: "Physical Medicine", icon: Activity, duration: "3 Years" },
      { name: "Emergency Medicine", icon: Siren, duration: "3 Years" },
    ],
  },
  surgical: {
    label: "Surgical",
    gradient: "from-emerald-500 to-emerald-600",
    items: [
      { name: "General Surgery", icon: Scissors, duration: "3 Years" },
      { name: "Orthopedics", icon: Bone, duration: "3 Years" },
      { name: "Ophthalmology", icon: Eye, duration: "3 Years" },
      { name: "ENT", icon: Ear, duration: "3 Years" },
      { name: "Obstetrics & Gynecology", icon: HeartPulse, duration: "3 Years" },
      { name: "Radiology", icon: ScanLine, duration: "3 Years" },
      { name: "Anesthesiology", icon: Pill, duration: "3 Years" },
      { name: "Plastic Surgery", icon: Wand2, duration: "3 Years" },
    ],
  },
  "non-clinical": {
    label: "Non-Clinical",
    gradient: "from-teal-500 to-teal-600",
    items: [
      { name: "Pathology", icon: Microscope, duration: "3 Years" },
      { name: "Microbiology", icon: Bug, duration: "3 Years" },
      { name: "Pharmacology", icon: FlaskConical, duration: "3 Years" },
      { name: "Biochemistry", icon: Atom, duration: "3 Years" },
      { name: "Physiology", icon: Activity, duration: "3 Years" },
      { name: "Anatomy", icon: PersonStanding, duration: "3 Years" },
      { name: "Community Medicine", icon: Users, duration: "3 Years" },
      { name: "Forensic Medicine", icon: Shield, duration: "3 Years" },
    ],
  },
};

const tabStyles: Record<string, { active: string }> = {
  clinical: { active: "from-cyan-500 to-cyan-600" },
  surgical: { active: "from-emerald-500 to-emerald-600" },
  "non-clinical": { active: "from-teal-500 to-teal-600" },
};

export const PGSpecializations = () => {
  const [mounted, setMounted] = useState(false);
  const [activeCategory, setActiveCategory] = useState("clinical");
  const CTA = useCTA();

  useEffect(() => setMounted(true), []);

  const currentData = specializations[activeCategory as keyof typeof specializations];

  return (
    <section className="pt-5 pb-12 md:pt-6 md:pb-16 bg-white dark:bg-slate-950">
      <div className="container-custom">
        {/* Header */}
        <motion.div
          initial={mounted ? { opacity: 0, y: 15 } : false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-8"
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 mb-4">
            Explore Specializations
          </span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-3">
            Find Your <span className="text-primary-strong dark:text-cyan-400">Perfect Medical Specialty</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            Browse through all MD/MS branches across clinical, surgical, and non-clinical disciplines available through NEET PG counselling.
          </p>
        </motion.div>

        {/* Tab Buttons */}
        <motion.div
          initial={mounted ? { opacity: 0, y: 15 } : false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex justify-center gap-2 mb-8"
        >
          {Object.entries(specializations).map(([key, { label }]) => (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`min-h-11 md:min-h-0 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                activeCategory === key
                  ? `bg-gradient-to-r ${tabStyles[key].active} text-white shadow-lg`
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </motion.div>

        {/* Cards Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3"
          >
            {currentData.items.map((item, index) => {
              const IconComponent = item.icon;
              return (
                <motion.div
                  key={item.name}
                  initial={mounted ? { opacity: 0, y: 15 } : false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.04 }}
                  className="bg-slate-50 dark:bg-slate-900 p-2.5 md:p-4 rounded-xl border border-slate-100 dark:border-slate-800 hover:shadow-md hover:border-cyan-200 dark:hover:border-cyan-800 transition-all group flex flex-col justify-between min-h-[92px] md:min-h-0"
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3 w-full min-w-0">
                    <div
                      className={`w-7 h-7 md:w-9 md:h-9 rounded-lg bg-gradient-to-br ${currentData.gradient} flex items-center justify-center flex-shrink-0`}
                    >
                      <IconComponent className="w-3.5 h-3.5 md:w-4 h-4 text-white" />
                    </div>
                    <div className="w-full min-w-0">
                      <p className="font-black text-[13px] sm:text-xs md:text-sm text-slate-900 dark:text-white leading-tight break-words">{item.name}</p>
                      <p className="text-[11.5px] md:text-[11.5px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                        {item.duration}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Note */}
        <motion.div
          initial={mounted ? { opacity: 0, y: 15 } : false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 md:p-5 mt-5 md:mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-100 dark:border-slate-800"
        >
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 font-bold text-center sm:text-left">
            Not sure which branch suits your rank and career goals?
          </p>
          <button
            onClick={() => CTA.whatsapp("Hi, I need help choosing the right branch for my NEET rank.")}
            className="inline-flex min-h-11 md:min-h-0 items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 text-white text-[13px] md:text-xs font-black uppercase tracking-wider hover:shadow-lg transition-all flex-shrink-0"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            Ask on WhatsApp
          </button>
        </motion.div>
      </div>
    </section>
  );
};
