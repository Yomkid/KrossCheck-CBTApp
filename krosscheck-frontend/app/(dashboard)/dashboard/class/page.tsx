// app/dashboard/web-dev-class/page.tsx
'use client';

import { useState, useEffect } from 'react';

interface StudentProgress {
  completedDays: number;
  totalDays: number;
  nextClass: string;
  assignmentsCompleted: number;
  totalAssignments: number;
}

export default function WebDevClassDashboard() {
  const [progress, setProgress] = useState<StudentProgress>({
    completedDays: 0,
    totalDays: 21,
    nextClass: 'Day 1: Welcome to Web Development',
    assignmentsCompleted: 0,
    totalAssignments: 21
  });
  
  const [classMaterials, setClassMaterials] = useState<any[]>([]);
  const [communityStats, setCommunityStats] = useState({
    online: 47,
    total: 147,
    messages: 234
  });

  useEffect(() => {
    // Fetch student progress and materials
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    // Simulate API call
    const studentData = {
      progress: {
        completedDays: 3,
        totalDays: 21,
        nextClass: 'Day 4: CSS Box Model & Layout',
        assignmentsCompleted: 3,
        totalAssignments: 21
      },
      materials: [
        {
          id: 1,
          title: 'Day 1: Welcome to Web Development',
          type: 'video',
          duration: '2 hours',
          completed: true,
          resources: 3,
          date: '2024-02-01'
        },
        {
          id: 2,
          title: 'Day 2: HTML Basics',
          type: 'video',
          duration: '2 hours',
          completed: true,
          resources: 4,
          date: '2024-02-02'
        },
        {
          id: 3,
          title: 'Day 3: CSS Fundamentals',
          type: 'video',
          duration: '2 hours',
          completed: true,
          resources: 5,
          date: '2024-02-03'
        },
        {
          id: 4,
          title: 'Day 4: CSS Box Model & Layout',
          type: 'live',
          duration: '2 hours',
          completed: false,
          resources: 0,
          date: '2024-02-04',
          liveTime: '10:00 AM'
        }
      ]
    };
    
    setProgress(studentData.progress);
    setClassMaterials(studentData.materials);
  };

  const progressPercentage = (progress.completedDays / progress.totalDays) * 100;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Welcome Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome to Web Development Sprint! 🚀
              </h1>
              <p className="text-gray-600">
                You're on Day {progress.completedDays + 1} of {progress.totalDays}. Keep going!
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4 mt-4 md:mt-0">
              <p className="text-sm text-blue-800 font-semibold">
                Next Live Class: {progress.nextClass}
              </p>
              <p className="text-xs text-blue-600">Starts in 2 hours 15 minutes</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Progress & Quick Actions */}
          <div className="lg:col-span-2 space-y-8">
            {/* Progress Overview */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Your Progress</h2>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="font-semibold">Course Completion</span>
                    <span className="text-blue-600 font-bold">{progressPercentage.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-green-500 h-3 rounded-full transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{progress.completedDays}</div>
                    <div className="text-sm text-gray-600">Days Completed</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{progress.assignmentsCompleted}</div>
                    <div className="text-sm text-gray-600">Assignments Done</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Class */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Today's Class</h2>
              
              {classMaterials.slice(0, 1).map((material) => (
                <div key={material.id} className="border border-gray-200 rounded-xl p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{material.title}</h3>
                      <p className="text-gray-600 text-sm">
                        {material.type === 'live' ? '🔴 Live Session' : '📹 Recording'} • {material.duration}
                      </p>
                    </div>
                    {material.completed ? (
                      <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                        Completed
                      </span>
                    ) : (
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                        Upcoming
                      </span>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                      {material.type === 'live' ? 'Join Live Class' : 'Watch Recording'}
                    </button>
                    <button className="border border-gray-300 hover:bg-gray-50 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                      Download Materials
                    </button>
                    {material.resources > 0 && (
                      <button className="text-blue-600 hover:text-blue-700 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                        View Resources ({material.resources})
                      </button>
                    )}
                  </div>

                  {material.liveTime && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-yellow-800 text-sm font-semibold">
                        ⏰ Live at {material.liveTime}. Don't forget to join!
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Class Materials */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Class Materials</h2>
              
              <div className="space-y-3">
                {classMaterials.map((material) => (
                  <div key={material.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${
                        material.completed ? 'bg-green-500' : 'bg-gray-300'
                      }`}></div>
                      <div>
                        <h4 className="font-semibold">{material.title}</h4>
                        <p className="text-sm text-gray-600">
                          {material.date} • {material.type === 'live' ? '🔴 Live' : '📹 Recorded'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {material.resources > 0 && (
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {material.resources} resources
                        </span>
                      )}
                      <button className="text-blue-600 hover:text-blue-700 text-sm font-semibold">
                        {material.completed ? 'Review' : 'Start'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Community & Resources */}
          <div className="space-y-8">
            {/* Community Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Community</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-green-800">🟢 {communityStats.online} Online</p>
                    <p className="text-sm text-green-600">{communityStats.total} Total Students</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition-colors">
                    Join Discord Community
                  </button>
                  <button className="w-full border border-gray-300 hover:bg-gray-50 py-3 rounded-lg font-semibold transition-colors">
                    Ask Question in Forum
                  </button>
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    {communityStats.messages} messages today
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Resources */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Quick Resources</h2>
              
              <div className="space-y-3">
                <a href="#" className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-blue-50 transition-colors group">
                  <span className="text-2xl mr-3">📚</span>
                  <div>
                    <p className="font-semibold group-hover:text-blue-600">Course eBook</p>
                    <p className="text-sm text-gray-600">Complete course materials</p>
                  </div>
                </a>
                
                <a href="#" className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-green-50 transition-colors group">
                  <span className="text-2xl mr-3">💻</span>
                  <div>
                    <p className="font-semibold group-hover:text-green-600">Code Templates</p>
                    <p className="text-sm text-gray-600">Starter files & examples</p>
                  </div>
                </a>
                
                <a href="#" className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-purple-50 transition-colors group">
                  <span className="text-2xl mr-3">🎓</span>
                  <div>
                    <p className="font-semibold group-hover:text-purple-600">Get Certificate</p>
                    <p className="text-sm text-gray-600">Upgrade to verified certificate</p>
                  </div>
                </a>
              </div>
            </div>

            {/* Upcoming Deadlines */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Upcoming Deadlines</h2>
              
              <div className="space-y-3">
                <div className="p-3 border border-orange-200 bg-orange-50 rounded-lg">
                  <p className="font-semibold text-orange-800">Assignment: Portfolio Website</p>
                  <p className="text-sm text-orange-600">Due: Tomorrow, 11:59 PM</p>
                </div>
                
                <div className="p-3 border border-gray-200 rounded-lg">
                  <p className="font-semibold">Live Q&A Session</p>
                  <p className="text-sm text-gray-600">Tomorrow, 6:00 PM</p>
                </div>
              </div>
            </div>

            {/* Support */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Need Help?</h2>
              
              <div className="space-y-3">
                <button className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <p className="font-semibold">📞 Book 1:1 Mentorship</p>
                  <p className="text-sm text-gray-600">Get personalized help</p>
                </button>
                
                <button className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <p className="font-semibold">❓ Technical Support</p>
                  <p className="text-sm text-gray-600">Having issues with setup?</p>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Certificate Upgrade Banner */}
        <div className="mt-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div>
              <h3 className="text-xl font-bold mb-2">🚀 Get Your Certificate!</h3>
              <p className="opacity-90">
                Upgrade to get a verified certificate, CBT exam, and LinkedIn badge. Stand out to employers!
              </p>
            </div>
            <div className="flex space-x-4 mt-4 md:mt-0">
              <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
                Learn More
              </button>
              <button className="bg-yellow-400 text-gray-900 px-6 py-3 rounded-lg font-semibold hover:bg-yellow-300 transition-colors">
                Upgrade Now - ₦3,500
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}