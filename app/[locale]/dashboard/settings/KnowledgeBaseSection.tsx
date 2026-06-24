"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Edit,
  Search,
  Tag,
  Eye,
  EyeOff,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  ApiKnowledgeBaseItem,
  KnowledgeBaseItem,
  KnowledgeBaseType,
  KNOWLEDGE_BASE_TYPE_LABELS,
} from "@/types/knowledge-base";
import {
  getKnowledgeBaseItems,
  createKnowledgeBaseItem,
  updateKnowledgeBaseItem,
  deleteKnowledgeBaseItem,
  toggleKnowledgeBaseItem,
} from "@/actions/knowledge-base-actions";

interface KnowledgeBaseSectionProps {
  initialData?: ApiKnowledgeBaseItem[];
}

export default function KnowledgeBaseSection({
  initialData = [],
}: KnowledgeBaseSectionProps) {
  const t = useTranslations("DashboardSettings.knowledgeBase");
  const [items, setItems] = useState<ApiKnowledgeBaseItem[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<KnowledgeBaseType | "all">(
    "all",
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ApiKnowledgeBaseItem | null>(
    null,
  );
  const [formData, setFormData] = useState<KnowledgeBaseItem>({
    type: "faq",
    title: "",
    content: "",
    tags: [],
    isActive: true,
  });
  const [tagInput, setTagInput] = useState("");

  // Filter items based on search and type
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        searchQuery === "" ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some((tag) =>
          tag.toLowerCase().includes(searchQuery.toLowerCase()),
        );

      const matchesType = filterType === "all" || item.type === filterType;

      return matchesSearch && matchesType;
    });
  }, [items, searchQuery, filterType]);

  // Group items by type
  const itemsByType = useMemo(() => {
    const grouped: Record<KnowledgeBaseType, ApiKnowledgeBaseItem[]> = {
      faq: [],
      policy: [],
      service_info: [],
      custom: [],
    };

    filteredItems.forEach((item) => {
      if (item.type in grouped) {
        grouped[item.type].push(item);
      }
    });

    return grouped;
  }, [filteredItems]);

  const handleAddNew = () => {
    setEditingItem(null);
    setFormData({
      type: "faq",
      title: "",
      content: "",
      tags: [],
      isActive: true,
    });
    setTagInput("");
    setIsDialogOpen(true);
  };

  const handleEdit = (item: ApiKnowledgeBaseItem) => {
    setEditingItem(item);
    setFormData({
      type: item.type,
      title: item.title,
      content: item.content,
      tags: item.tags || [],
      isActive: item.isActive,
    });
    setTagInput("");
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error(t("toasts.fillRequired"));
      return;
    }

    setIsLoading(true);
    try {
      if (editingItem) {
        const result = await updateKnowledgeBaseItem(editingItem._id, formData);
        if (result.error) {
          toast.error(result.error);
        } else {
          setItems(
            items.map((item) =>
              item._id === editingItem._id ? result.data! : item,
            ),
          );
          toast.success(t("toasts.updated"));
          setIsDialogOpen(false);
        }
      } else {
        const result = await createKnowledgeBaseItem(formData);
        if (result.error) {
          toast.error(result.error);
        } else {
          setItems([...items, result.data!]);
          toast.success(t("toasts.created"));
          setIsDialogOpen(false);
        }
      }
    } catch (error) {
      toast.error(t("toasts.saveFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("confirmDelete"))) return;

    setIsLoading(true);
    try {
      const result = await deleteKnowledgeBaseItem(id);
      if (result.error) {
        toast.error(result.error);
      } else {
        setItems(items.filter((item) => item._id !== id));
        toast.success(t("toasts.deleted"));
      }
    } catch (error) {
      toast.error(t("toasts.deleteFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (id: string) => {
    try {
      const result = await toggleKnowledgeBaseItem(id);
      if (result.error) {
        toast.error(result.error);
      } else {
        setItems(items.map((item) => (item._id === id ? result.data! : item)));
      }
    } catch (error) {
      toast.error(t("toasts.toggleFailed"));
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()],
      });
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((tag) => tag !== tagToRemove),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            {t("heading")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <Button onClick={handleAddNew} className="btn-gradient">
            <Plus className="w-4 h-4 mr-2" />
            {t("addItem")}
          </Button>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingItem
                  ? t("editItem")
                  : t("addTitle")}
              </DialogTitle>
              <DialogDescription>
                {t(`typeDescriptions.${formData.type}`)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t("fields.type")}</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: KnowledgeBaseType) =>
                    setFormData({ ...formData, type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(KNOWLEDGE_BASE_TYPE_LABELS).map(
                      (key) => (
                        <SelectItem key={key} value={key}>
                          {t(`types.${key}`)}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  {formData.type === "faq"
                    ? t("fields.question")
                    : t("fields.title")}{" "}
                  *
                </Label>
                <Input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder={
                    formData.type === "faq"
                      ? t("placeholders.faqQuestion")
                      : t("placeholders.title")
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>
                  {formData.type === "faq"
                    ? t("fields.answer")
                    : t("fields.content")}{" "}
                  *
                </Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  placeholder={
                    formData.type === "faq"
                      ? t("placeholders.faqAnswer")
                      : t("placeholders.content")
                  }
                  className="min-h-[120px]"
                />
              </div>

              <div className="space-y-2">
                <Label>{t("fields.tags")}</Label>
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder={t("fields.tagPlaceholder")}
                  />
                  <Button type="button" onClick={addTag} variant="outline">
                    {t("actions.addTag")}
                  </Button>
                </div>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="flex items-center gap-1"
                      >
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="ml-1 hover:text-destructive"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("fields.active")}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t("fields.activeDescription")}
                  </p>
                </div>
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isActive: checked })
                  }
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isLoading}
                >
                  {t("actions.cancel")}
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={isLoading}
                  className="btn-gradient"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  {editingItem ? t("actions.update") : t("actions.create")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={filterType}
          onValueChange={(value: KnowledgeBaseType | "all") =>
            setFilterType(value)
          }
        >
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allTypes")}</SelectItem>
            {Object.keys(KNOWLEDGE_BASE_TYPE_LABELS).map((key) => (
              <SelectItem key={key} value={key}>
                {t(`types.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Items List */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground border border-border rounded-lg">
          <p className="text-lg font-medium mb-2">{t("empty.title")}</p>
          <p className="text-sm">
            {searchQuery || filterType !== "all"
              ? t("empty.adjustFilters")
              : t("empty.addFirst")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filterType === "all"
            ? // Show grouped by type
              Object.entries(itemsByType).map(([type, typeItems]) => {
                if (typeItems.length === 0) return null;
                return (
                  <div key={type} className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      {t(`types.${type}`)}
                      <Badge variant="secondary">{typeItems.length}</Badge>
                    </h4>
                    <div className="space-y-3">
                      {typeItems.map((item) => (
                        <KnowledgeBaseItemCard
                          key={item._id}
                          item={item}
                          onEdit={() => handleEdit(item)}
                          onDelete={() => handleDelete(item._id)}
                          onToggleActive={() => handleToggleActive(item._id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            : // Show filtered items
              filteredItems.map((item) => (
                <KnowledgeBaseItemCard
                  key={item._id}
                  item={item}
                  onEdit={() => handleEdit(item)}
                  onDelete={() => handleDelete(item._id)}
                  onToggleActive={() => handleToggleActive(item._id)}
                />
              ))}
        </div>
      )}
    </div>
  );
}

interface KnowledgeBaseItemCardProps {
  item: ApiKnowledgeBaseItem;
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
}

function KnowledgeBaseItemCard({
  item,
  onEdit,
  onDelete,
  onToggleActive,
}: KnowledgeBaseItemCardProps) {
  const t = useTranslations("DashboardSettings.knowledgeBase");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-lg border border-border hover:border-primary/30 transition-colors bg-card"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline">
                  {t(`types.${item.type}`)}
                </Badge>
                {!item.isActive && (
                  <Badge variant="secondary" className="text-xs">
                    {t("inactive")}
                  </Badge>
                )}
              </div>
              <h4 className="font-medium text-foreground mb-1">{item.title}</h4>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {item.content}
              </p>
            </div>
          </div>

          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-xs flex items-center gap-1"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Switch checked={item.isActive} onCheckedChange={onToggleActive} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Edit className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Edit className="w-4 h-4 mr-2" />
                {t("actions.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                {t("actions.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.div>
  );
}
