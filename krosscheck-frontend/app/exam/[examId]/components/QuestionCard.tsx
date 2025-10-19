import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Question } from '@/hooks/useExamAttempt';

interface QuestionCardProps {
    question: Question;
    questionIndex: number;
    totalQuestions: number;
    selectedAnswer: number | null;
    onAnswerSelect: (optionIndex: number) => void;
    direction: number;
}

export function QuestionCard({
    question,
    questionIndex,
    totalQuestions,
    selectedAnswer,
    onAnswerSelect,
    direction,
}: QuestionCardProps) {
    const variants = {
        enter: (direction: number) => ({
            x: direction > 0 ? 300 : -300,
            opacity: 0,
        }),
        center: {
            x: 0,
            opacity: 1,
        },
        exit: (direction: number) => ({
            x: direction > 0 ? -300 : 300,
            opacity: 0,
        }),
    };

    return (
        <div className="relative w-full flex-1 group overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                    key={questionIndex}
                    custom={direction}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                >
                    <Card className="w-full">
                        <CardHeader className="pb-4 space-y-3">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={questionIndex}
                                    initial={{ y: -10, opacity: 0, scale: 0.9 }}
                                    animate={{ y: 0, opacity: 1, scale: 1 }}
                                    exit={{ y: 10, opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.25, ease: 'easeOut' }}
                                    className="w-fit px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md font-medium text-lg shadow-sm ring-1 ring-blue-200"
                                >
                                    Question {questionIndex + 1}
                                </motion.div>
                            </AnimatePresence>

                            <CardTitle className="text-lg lg:text-xl text-slate-800 leading-relaxed font-medium">
                                {question.text}
                            </CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-3 lg:space-y-4">
                            {question.options.map((option, i) => {
                                const isSelected = selectedAnswer === i;

                                return (
                                    <motion.div
                                        key={i}
                                        onClick={() => onAnswerSelect(i)}
                                        whileTap={{ scale: 0.97 }}
                                        animate={
                                            isSelected
                                                ? {
                                                    scale: 1.02,
                                                    boxShadow: '0px 4px 12px rgba(37, 99, 235, 0.2)',
                                                }
                                                : { scale: 1, boxShadow: '0px 0px 0px rgba(0,0,0,0)' }
                                        }
                                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                        className={`
                      p-4 border rounded-lg cursor-pointer transition-all
                      ${isSelected
                                                ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-100'
                                                : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                                            }
                    `}
                                    >
                                        <div className="flex items-start">
                                            <motion.div
                                                animate={
                                                    isSelected
                                                        ? { scale: 1.2, backgroundColor: '#2563eb', color: '#fff' }
                                                        : { scale: 1, backgroundColor: '#f1f5f9', color: '#475569' }
                                                }
                                                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                                                className="h-8 w-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0"
                                            >
                                                {String.fromCharCode(65 + i)}
                                            </motion.div>

                                            <span className="text-slate-800 text-sm lg:text-base leading-relaxed">
                                                {option}
                                            </span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </CardContent>
                    </Card>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}