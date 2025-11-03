// components/AssignmentSubmit.tsx
'use client';

import { useState } from 'react';

export default function AssignmentSubmit() {
  const [submission, setSubmission] = useState({
    projectUrl: '',
    githubUrl: '',
    notes: ''
  });

  const currentAssignment = {
    title: 'Day 3: Build Your About Page',
    description: 'Create an about page with HTML and style it with CSS',
    requirements: [
      'Use semantic HTML elements',
      'Apply CSS styling',
      'Make it responsive',
      'Include at least one image'
    ],
    dueDate: '2024-02-04T23:59:00'
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle assignment submission
    console.log('Submitting assignment:', submission);
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-bold mb-4">Submit Assignment</h2>
      
      <div className="mb-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-blue-800 mb-2">{currentAssignment.title}</h3>
        <p className="text-blue-700 mb-3">{currentAssignment.description}</p>
        <div className="space-y-1">
          {currentAssignment.requirements.map((req, index) => (
            <div key={index} className="flex items-center text-sm">
              <span className="text-green-500 mr-2">✓</span>
              {req}
            </div>
          ))}
        </div>
        <p className="text-sm text-orange-600 mt-2">
          ⏰ Due: {new Date(currentAssignment.dueDate).toLocaleString()}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold mb-2">Project URL</label>
          <input
            type="url"
            value={submission.projectUrl}
            onChange={(e) => setSubmission({...submission, projectUrl: e.target.value})}
            placeholder="https://your-project.netlify.app"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">GitHub Repository</label>
          <input
            type="url"
            value={submission.githubUrl}
            onChange={(e) => setSubmission({...submission, githubUrl: e.target.value})}
            placeholder="https://github.com/yourusername/project"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Notes (Optional)</label>
          <textarea
            value={submission.notes}
            onChange={(e) => setSubmission({...submission, notes: e.target.value})}
            placeholder="Any comments about your submission..."
            rows={4}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors"
        >
          Submit Assignment
        </button>
      </form>
    </div>
  );
}