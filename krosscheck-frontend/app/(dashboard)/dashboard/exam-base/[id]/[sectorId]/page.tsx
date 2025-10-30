import SectorExamManager from "../../sector-exam/components/SectorExamManager";

interface Props {
  params: {
    sectorId: string;
  };
}

export default function SectorPage({ params }: Props) {
  const { sectorId } = params;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Manage Exams for Sector</h1>
      <SectorExamManager sectorId={sectorId} />
    </div>
  );
}
