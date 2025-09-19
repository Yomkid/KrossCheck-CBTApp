// src/app/dashboard/menus/components/CreateMenuForm.tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { CreateNavigationMenuDto } from '@/lib/services/navigation-menu.service';

interface CreateMenuFormProps {
  onSubmit: (data: CreateNavigationMenuDto) => void;
  onCancel: () => void;
}

export function CreateMenuForm({ onSubmit, onCancel }: CreateMenuFormProps) {
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [icon, setIcon] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      path,
      icon,
      isVisible,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Menu Title"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="path">Path</Label>
        <Input
          id="path"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          required
          placeholder="/path"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="icon">Icon (optional)</Label>
        <Input
          id="icon"
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          placeholder="Icon name"
        />
      </div>
      <div className="flex items-center space-x-2">
        <Switch
          id="isVisible"
          checked={isVisible}
          onCheckedChange={setIsVisible}
        />
        <Label htmlFor="isVisible">Visible</Label>
      </div>
      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Create</Button>
      </div>
    </form>
  );
}