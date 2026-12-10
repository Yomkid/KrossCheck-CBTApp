import SectorExamManager from "../../sector-exam/components/SectorExamManager";

interface Props {
  params: Promise<{
    id: string;
    sectorId: string;
  }>;
}

export default async function SectorPage({ params }: Props) {
  const { sectorId } = await params;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Manage Exams for Sector</h1>
      <SectorExamManager sectorId={sectorId} />
    </div>
  );
}
