// components/ProgressTracker.tsx
'use client';

interface ProgressItem {
  day: number;
  title: string;
  completed: boolean;
  current: boolean;
  resources: number;
  assignment: boolean;
}

export default function ProgressTracker() {
  const progress: ProgressItem[] = [
    { day: 1, title: 'Welcome to Web Development', completed: true, current: false, resources: 3, assignment: true },
    { day: 2, title: 'HTML Basics', completed: true, current: false, resources: 4, assignment: true },
    { day: 3, title: 'CSS Fundamentals', completed: true, current: false, resources: 5, assignment: true },
    { day: 4, title: 'CSS Box Model & Layout', completed: false, current: true, resources: 0, assignment: false },
    { day: 5, title: 'Website Navigation', completed: false, current: false, resources: 0, assignment: false },
    // ... more days
  ];

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-bold mb-4">21-Day Progress</h2>
      <div className="space-y-3">
        {progress.map((item) => (
          <div key={item.day} className={`flex items-center p-3 rounded-lg border ${
            item.current ? 'border-blue-500 bg-blue-50' : 
            item.completed ? 'border-green-200 bg-green-50' : 'border-gray-200'
          }`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${
              item.completed ? 'bg-green-500 text-white' :
              item.current ? 'bg-blue-500 text-white' : 'bg-gray-300'
            }`}>
              {item.completed ? '✓' : item.day}
            </div>
            <div className="flex-1">
              <p className={`font-semibold ${
                item.current ? 'text-blue-800' : ''
              }`}>
                Day {item.day}: {item.title}
              </p>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                {item.resources > 0 && (
                  <span>📚 {item.resources} resources</span>
                )}
                {item.assignment && (
                  <span className={item.completed ? 'text-green-600' : 'text-orange-600'}>
                    {item.completed ? '✅ Assignment done' : '📝 Assignment pending'}
                  </span>
                )}
              </div>
            </div>
            <button className={`px-3 py-1 rounded text-sm font-semibold ${
              item.completed ? 'bg-gray-100 text-gray-700' :
              item.current ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}>
              {item.completed ? 'Review' : item.current ? 'Continue' : 'Start'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}