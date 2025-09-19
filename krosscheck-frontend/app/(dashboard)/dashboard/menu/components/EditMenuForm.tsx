// src/app/dashboard/menus/components/EditMenuForm.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { NavigationMenu, UpdateNavigationMenuDto } from '@/lib/services/navigation-menu.service';

interface EditMenuFormProps {
  menu: NavigationMenu;
  onSubmit: (data: UpdateNavigationMenuDto) => void;
  onCancel: () => void;
}

export function EditMenuForm({ menu, onSubmit, onCancel }: EditMenuFormProps) {
  const [title, setTitle] = useState(menu.title);
  const [path, setPath] = useState(menu.path);
  const [icon, setIcon] = useState(menu.icon || '');
  const [isVisible, setIsVisible] = useState(menu.isVisible);

  useEffect(() => {
    setTitle(menu.title);
    setPath(menu.path);
    setIcon(menu.icon || '');
    setIsVisible(menu.isVisible);
  }, [menu]);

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
        <Button type="submit">Update</Button>
      </div>
    </form>
  );
}