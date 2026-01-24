
import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, X, MousePointer2 } from 'lucide-react';
import { markBuilderTourSeen } from '../services/trackingService';

interface Step {
    target: string; // data-tour attribute value
    title: string;
    content: string;
    position?: 'top' | 'bottom' | 'left' | 'right';
}

interface BuilderOnboardingProps {
    isActive: boolean;
    onComplete: () => void;
    onStepChange?: (stepIndex: number, stepTarget: string) => void;
}

const TOUR_STEPS: Step[] = [
    {
        target: 'library-panel',
        title: 'Component Library',
        content: 'This is your toolkit. Drag and drop Indicators, Logic conditions, and Actions from here onto the canvas.',
        position: 'right'
    },
    {
        target: 'canvas-area',
        title: 'Strategy Canvas',
        content: 'Your workspace. Blocks dropped here form your strategy pipeline. Connect them logically to build your algo.',
        position: 'top' // Will be handled by isLargeTarget logic
    },
    {
        target: 'templates-btn',
        title: 'Smart Templates',
        content: 'Stuck? Click here to load pre-built "2026 Meta" strategies like Smart Money Concepts (SMC) or AI Mean Reversion.',
        position: 'bottom'
    },
    {
        target: 'generate-btn',
        title: 'AI Code Generation',
        content: 'Once your logic is ready, click here. Our Gemini AI will convert your visual blocks into production-ready Python code for Freqtrade.',
        position: 'bottom'
    }
];

const BuilderOnboarding: React.FC<BuilderOnboardingProps> = ({ isActive, onComplete, onStepChange }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [rect, setRect] = useState<DOMRect | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (!isActive) return;

        // Notify parent of step change (e.g., to open menus/drawers)
        onStepChange?.(currentStep, TOUR_STEPS[currentStep].target);

        // Small delay to ensure DOM is ready and transitions allow spotlight to move smoothly
        // Increased slightly to accommodate mobile drawer animations
        const timer = setTimeout(() => {
            updateRect();
            setIsVisible(true);
        }, 550);

        window.addEventListener('resize', updateRect);
        return () => {
            window.removeEventListener('resize', updateRect);
            clearTimeout(timer);
        };
    }, [isActive, currentStep, onStepChange]);

    const updateRect = () => {
        const step = TOUR_STEPS[currentStep];
        const element = document.querySelector(`[data-tour="${step.target}"]`);
        if (element) {
            const r = element.getBoundingClientRect();
            // Add some padding
            setRect({
                ...r,
                top: r.top - 8,
                left: r.left - 8,
                width: r.width + 16,
                height: r.height + 16,
                bottom: r.bottom + 8,
                right: r.right + 8,
            } as DOMRect);
        }
    };

    const handleNext = () => {
        if (currentStep < TOUR_STEPS.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            finishTour();
        }
    };

    const finishTour = () => {
        setIsVisible(false);
        markBuilderTourSeen();
        setTimeout(onComplete, 300);
    };

    if (!isActive || !rect) return null;

    const step = TOUR_STEPS[currentStep];
    const isLast = currentStep === TOUR_STEPS.length - 1;

    // Calculate Tooltip Position
    let tooltipStyle: React.CSSProperties = {};
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Heuristic: If target is very large (likely the canvas), place tooltip inside top-left
    const isLargeTarget = rect.height > viewportHeight * 0.6 && rect.width > viewportWidth * 0.5;

    if (isLargeTarget) {
        // Place inside, near top-left but with padding
        tooltipStyle = { top: rect.top + 24, left: rect.left + 24 };
    } else {
        // Standard External Positioning
        if (step.position === 'right') {
            tooltipStyle = { top: rect.top, left: rect.right + 16 };
        } else if (step.position === 'bottom') {
            tooltipStyle = { top: rect.bottom + 16, left: rect.left };
        } else if (step.position === 'top') {
            tooltipStyle = { bottom: viewportHeight - rect.top + 16, left: rect.left };
        } else {
             // Default fallback
             tooltipStyle = { top: rect.bottom + 16, left: rect.left };
        }
    }

    // Safety Clamp to Viewport to prevent overflow
    // We assume tooltip width approx 320px
    if (tooltipStyle.left && (tooltipStyle.left as number) + 340 > viewportWidth) {
        // If overflows right, align to right edge or flip
        tooltipStyle.left = undefined;
        tooltipStyle.right = 16; 
    }
    // Check if bottom positioning goes off screen
    if (tooltipStyle.top && (tooltipStyle.top as number) + 200 > viewportHeight) {
         // Flip to top if space allows
         if (rect.top > 220) {
            tooltipStyle.top = undefined;
            tooltipStyle.bottom = viewportHeight - rect.top + 16;
         } else {
            // Clamp to bottom
            tooltipStyle.top = undefined;
            tooltipStyle.bottom = 16;
         }
    }

    return createPortal(
        <div className={`fixed inset-0 z-[9999] transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
            {/* Spotlight Shadow Layer - Using box-shadow trick for "hole" */}
            <div 
                className="absolute transition-all duration-500 ease-in-out pointer-events-none"
                style={{
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height,
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.75)',
                    borderRadius: '12px'
                }}
            />

            {/* Pulsing Border on Target */}
            <div 
                className="absolute border-2 border-blue-500 rounded-xl transition-all duration-500 ease-in-out pointer-events-none animate-pulse"
                style={{
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height,
                }}
            />

            {/* Tooltip Card */}
            <div 
                className="absolute w-80 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-6 transition-all duration-500 z-[10000]"
                style={tooltipStyle}
            >
                <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center text-blue-400 shrink-0">
                        <MousePointer2 size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white mb-1">{step.title}</h3>
                        <p className="text-sm text-slate-400 leading-relaxed">{step.content}</p>
                    </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                    <div className="flex gap-1">
                        {TOUR_STEPS.map((_, i) => (
                            <div 
                                key={i}
                                className={`w-2 h-2 rounded-full transition-colors ${i === currentStep ? 'bg-blue-500' : 'bg-slate-700'}`}
                            />
                        ))}
                    </div>
                    
                    <div className="flex gap-2">
                        <button 
                            onClick={finishTour}
                            className="text-xs text-slate-500 hover:text-white px-3 py-2 font-medium"
                        >
                            Skip
                        </button>
                        <button 
                            onClick={handleNext}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-lg shadow-blue-900/20"
                        >
                            {isLast ? 'Finish' : 'Next'} 
                            {isLast ? <Check size={14}/> : <ArrowRight size={14}/>}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default BuilderOnboarding;
