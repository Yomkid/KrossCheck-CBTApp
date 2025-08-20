import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { TrendingUp, Users, BookOpen, FileText } from "lucide-react";

export function StatCards() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Total Exams"
        value="24"
        icon={<FileText className="h-4 w-4 text-primary-600" />}
        trend="12% from last month"
      />
      <StatCard
        title="Active Students"
        value="156"
        icon={<Users className="h-4 w-4 text-primary-600" />}
        trend="8% from last month"
      />
      <StatCard
        title="Questions"
        value="482"
        icon={<BookOpen className="h-4 w-4 text-primary-600" />}
        trend="23% from last month"
      />
      <StatCard
        title="Completion Rate"
        value="89%"
        icon={<TrendingUp className="h-4 w-4 text-primary-600" />}
        trend="5% from last month"
      />
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
}) {
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-600">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-slate-500 mt-1">{trend}</p>
      </CardContent>
    </Card>
  );
}