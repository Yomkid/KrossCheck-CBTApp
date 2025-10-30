"use client";

import { useState, useEffect } from "react";
import apiClient from "@/lib/api/client";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type Exam = {
  id: string;
  title: string;
};

type Sector = {
  id: string;
  name: string;
};

type SectorExam = {
  id: string;
  sector: Sector;
  exam: Exam;
};

export default function SectorExamManager({ sectorId }: { sectorId: string }) {
  const [exams, setExams] = useState<SectorExam[]>([]);
  const [availableExams, setAvailableExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(useSensor(PointerSensor));

  useEffect(() => {
    fetchExams();
  }, [sectorId]);

  async function fetchExams() {
    setLoading(true);
    try {
      const [sectorExams, allExams] = await Promise.all([
        apiClient.get(`/sector-exams/sector/${sectorId}`).then((res) => res.data),
        apiClient.get(`/exams`).then((res) => res.data),
      ]);

      setExams(sectorExams);
      setAvailableExams(allExams.filter((e: Exam) => !sectorExams.some((s: any) => s.exam.id === e.id)));
    } finally {
      setLoading(false);
    }
  }

  async function addExam(examId: string) {
    await apiClient.post("/sector-exams", { sectorId, examId });
    fetchExams();
  }

  async function removeExam(sectorExamId: string) {
    await apiClient.delete(`/sector-exams/${sectorExamId}`);
    fetchExams();
  }

  function handleDragEnd(event: any) {
    const { active, over } = event;
    if (active.id !== over.id) {
      setExams((prev) => {
        const oldIndex = prev.findIndex((e) => e.id === active.id);
        const newIndex = prev.findIndex((e) => e.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Sector Exams</h2>

      <div className="flex gap-2 flex-wrap">
        {availableExams.map((exam) => (
          <button
            key={exam.id}
            onClick={() => addExam(exam.id)}
            className="px-3 py-1 bg-green-500 text-white rounded"
          >
            + {exam.title}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={exams.map((e) => e.id)} strategy={verticalListSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map((exam) => (
                <SortableExamCard key={exam.id} exam={exam} onRemove={removeExam} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

// -----------------------------------------
// Sortable Card Component
// -----------------------------------------
function SortableExamCard({ exam, onRemove }: { exam: SectorExam; onRemove: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: exam.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="p-4 border rounded shadow flex justify-between items-center bg-white"
    >
      <span>{exam.exam.title}</span>
      <button
        onClick={() => onRemove(exam.id)}
        className="px-2 py-1 bg-red-500 text-white rounded"
      >
        Remove
      </button>
    </div>
  );
}
