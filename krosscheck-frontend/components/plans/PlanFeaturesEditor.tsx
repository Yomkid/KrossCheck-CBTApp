// components/plans/PlanFeaturesEditor.tsx
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface PlanFeaturesEditorProps {
  features: Record<string, any>;
  onChange: (features: Record<string, any>) => void;
}

export function PlanFeaturesEditor({ features, onChange }: PlanFeaturesEditorProps) {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  const handleAddFeature = () => {
    if (!newKey.trim()) return;
    
    const key = newKey.trim();
    const value = newValue.trim() || true;
    
    onChange({
      ...features,
      [key]: value,
    });
    
    setNewKey('');
    setNewValue('');
  };

  const handleRemoveFeature = (key: string) => {
    const newFeatures = { ...features };
    delete newFeatures[key];
    onChange(newFeatures);
  };

  const handleToggleFeature = (key: string) => {
    onChange({
      ...features,
      [key]: !features[key],
    });
  };

  const handleUpdateValue = (key: string, value: string) => {
    onChange({
      ...features,
      [key]: value === 'true' ? true : value === 'false' ? false : value,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan Features</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="feature-key">Feature Name</Label>
              <Input
                id="feature-key"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="e.g., maxUsers"
                onKeyPress={(e) => e.key === 'Enter' && handleAddFeature()}
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="feature-value">Value (optional)</Label>
              <Input
                id="feature-value"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="e.g., 10 or true"
                onKeyPress={(e) => e.key === 'Enter' && handleAddFeature()}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAddFeature}>
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {Object.entries(features).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <code className="px-2 py-1 bg-muted rounded text-sm">
                    {key}
                  </code>
                  <Badge variant="outline">
                    {typeof value === 'boolean' ? 'boolean' : typeof value}
                  </Badge>
                  <span className="text-sm">
                    {typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {typeof value === 'boolean' ? (
                    <Switch
                      checked={value}
                      onCheckedChange={() => handleToggleFeature(key)}
                    />
                  ) : (
                    <Input
                      value={String(value)}
                      onChange={(e) => handleUpdateValue(key, e.target.value)}
                      className="w-32"
                    />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveFeature(key)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            
            {Object.keys(features).length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                No features added. Add features to customize this plan.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}