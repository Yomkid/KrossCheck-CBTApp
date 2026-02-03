export const SimulatorProgress = ({ step }: { step: 1 | 2 | 3 }) => {
  const steps = ['Select Subjects', 'Configure Test', 'Review & Start'];

  return (
    <div className="flex items-center gap-6 mb-6">
      {steps.map((label, i) => {
        const index = (i + 1) as 1 | 2 | 3;
        return (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
              ${step >= index ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-600'}`}
            >
              {index}
            </div>
            <span className={step >= index ? 'text-gray-900' : 'text-gray-400'}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
