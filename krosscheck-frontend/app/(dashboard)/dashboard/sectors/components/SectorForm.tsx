'use client';

import React, { useState } from 'react';
import { CreateSectorDto } from '../../../../../types/sector';
import { createSector } from '@/lib/services/sectors';

interface Props {
  onCreated: () => void;
}

export const SectorForm: React.FC<Props> = ({ onCreated }) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'GENERAL' | 'ORGANIZATION'>('GENERAL');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSector({ name, code, type });
      setName('');
      setCode('');
      setType('GENERAL');
      onCreated();
    } catch (err) {
      console.error(err);
      alert('Error creating sector');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2 p-4 border rounded-lg bg-white">
      <h2 className="text-lg font-bold mb-2">Add Sector</h2>
      <input
        type="text"
        placeholder="Name"
        className="w-full border px-2 py-1 rounded"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <input
        type="text"
        placeholder="Code"
        className="w-full border px-2 py-1 rounded"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
      />
      <textarea
        placeholder="Description (optional)"
        className="w-full border px-2 py-1 rounded"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select
        className="w-full border px-2 py-1 rounded"
        value={type}
        onChange={(e) => setType(e.target.value as any)}
      >
        <option value="GENERAL">GENERAL</option>
        <option value="ORGANIZATION">ORGANIZATION</option>
      </select>
      <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Create</button>
    </form>
  );
};
