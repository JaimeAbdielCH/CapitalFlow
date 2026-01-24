
import React, { useState } from 'react';
import { X, ArrowRight, ArrowLeft, BrainCircuit, Activity, Layers, CheckCircle } from 'lucide-react';

interface OnboardingTourProps {
    onClose: () => void;
}

const STEPS = [
    {
        title: "Welcome to Capital Flow",
        description: "Your professional-grade algorithmic trading strategy builder. Let's get you set up with the 2026 Meta strategies.",
        icon: <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mb-4 shadow-lg shadow-blue-900/50">C</div>
    },
    {
        title: "Strategy Builder",
        description: "Drag and drop indicators, logic, and actions. We've just added 5 new templates including 'Smart Money Concepts' and 'AI-Adaptive Mean Reversion'.",
        icon: <Layers size={48} className="text-purple-500 mb-4" />
    },
    {
        title: "Market Stream",
        description: "Monitor real-time price action and market structure directly within the app before deploying your bots.",
        icon: <Activity size={48} className="text-green-500 mb-4" />
    },
    {
        title: "AI Architect",
        description: "Describe your thesis in plain English, and our Gemini AI will construct the mathematical logic for you automatically.",
        icon: <BrainCircuit size={48} className="text-yellow-500 mb-4" />
    }
];

const OnboardingTour: React.FC<OnboardingTourProps> = ({ onClose }) => {
    const [currentStep, setCurrentStep] = useState(0);

    const handleNext = () => {
        if (currentStep < STEPS.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full relative overflow-hidden flex flex-col">
                {/* Progress Bar */}
                <div className="h-1 bg-slate-800 w-full">
                    <div 
                        className="h-full bg-blue-500 transition-all duration-300 ease-out"
                        style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                    />
                </div>

                <div className="p-8 text-center flex-1 flex flex-col items-center justify-center min-h-[300px]">
                    <div className="animate-in zoom-in-50 fade-in duration-300 key={currentStep}">
                        {STEPS[currentStep].icon}
                    </div>
                    
                    <h2 className="text-2xl font-bold text-white mb-3 animate-in slide-in-from-bottom-2 fade-in duration-300 key={`t-${currentStep}`}">
                        {STEPS[currentStep].title}
                    </h2>
                    
                    <p className="text-slate-400 leading-relaxed animate-in slide-in-from-bottom-4 fade-in duration-300 key={`d-${currentStep}`}">
                        {STEPS[currentStep].description}
                    </p>
                </div>

                <div className="p-6 border-t border-slate-800 flex justify-between items-center bg-slate-950/50">
                    <button 
                        onClick={currentStep === 0 ? onClose : handlePrev}
                        className={`text-slate-500 hover:text-white text-sm font-medium transition-colors ${currentStep === 0 ? 'hover:text-slate-400' : ''}`}
                    >
                        {currentStep === 0 ? 'Skip Tour' : 'Back'}
                    </button>

                    <div className="flex gap-1">
                        {STEPS.map((_, idx) => (
                            <div 
                                key={idx} 
                                className={`w-2 h-2 rounded-full transition-colors ${idx === currentStep ? 'bg-blue-500' : 'bg-slate-700'}`}
                            />
                        ))}
                    </div>

                    <button 
                        onClick={handleNext}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-blue-900/20 transition-all flex items-center gap-2"
                    >
                        {currentStep === STEPS.length - 1 ? (
                            <>Get Started <CheckCircle size={16}/></>
                        ) : (
                            <>Next <ArrowRight size={16}/></>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OnboardingTour;
