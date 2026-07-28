"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  Clock,
  DollarSign,
  Edit,
  Eye,
  EyeOff,
  Loader2,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ApiService, ApiServiceCategory, Service } from "@/types/service";
import ServiceModal from "./Modal";
import CategoryModal from "./CategoryModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  createCategory,
  createService,
  deleteService,
  toggleService,
  updateCategory,
  updateService,
} from "@/actions/service-actions";

type CategoryGroup = ApiServiceCategory & {
  isSynthetic?: boolean;
  services: Service[];
};

const UNCATEGORIZED_ID = "__uncategorized";

const getCategoryId = (
  category?: ApiService["category"],
): string | undefined => {
  if (!category) return undefined;
  if (typeof category === "string") return category;
  return category._id;
};

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export default function Services({
  data,
  categories,
}: {
  data: ApiService[];
  categories: ApiServiceCategory[];
}) {
  const t = useTranslations("DashboardServices");
  const locale = useLocale();
  const router = useRouter();
  const [services, setServices] = useState<Service[]>(() =>
    data.map((apiService) => ({
      _id: apiService._id,
      category: getCategoryId(apiService.category),
      name: apiService.name,
      description: apiService.description || "",
      durationMins: apiService.durationMins,
      price: apiService.price,
      isActive: apiService.isActive,
      bookingsCounts: apiService.bookingsCount || 0,
    })),
  );

  const [categoryOptions, setCategoryOptions] = useState<ApiServiceCategory[]>(
    () => {
      const byId = new Map<string, ApiServiceCategory>();

      for (const category of categories) {
        byId.set(category._id, category);
      }

      for (const service of data) {
        const categoryId = getCategoryId(service.category);
        if (!categoryId || byId.has(categoryId)) continue;

        byId.set(categoryId, {
          _id: categoryId,
          name:
            typeof service.category === "object" && service.category?.name
              ? service.category.name
              : t("fallback.unnamedCategory"),
        });
      }

      return Array.from(byId.values());
    },
  );

  const [isLoadingService, setIsLoadingService] = useState(false);
  const [isLoadingCategory, setIsLoadingCategory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [isServiceDialogOpen, setIsServiceDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingCategory, setEditingCategory] =
    useState<ApiServiceCategory | null>(null);
  const [formData, setFormData] = useState({
    category: "",
    name: "",
    description: "",
    durationMins: 15,
    price: 0,
    bufferBeforeMins: 0,
    bufferAfterMins: 0,
    isActive: true,
  });

  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
    description: "",
  });

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const activeServices = services.filter((service) => service.isActive);

  const groupedCategories = useMemo(() => {
    const map = new Map<string, CategoryGroup>();

    for (const category of categoryOptions) {
      map.set(category._id, {
        ...category,
        isSynthetic: false,
        services: [],
      });
    }

    for (const service of services) {
      const categoryId = service.category || UNCATEGORIZED_ID;

      if (!map.has(categoryId)) {
        map.set(categoryId, {
          _id: categoryId,
          name:
            categoryId === UNCATEGORIZED_ID
              ? t("fallback.uncategorized")
              : t("fallback.category"),
          isSynthetic: categoryId === UNCATEGORIZED_ID,
          services: [],
        });
      }

      map.get(categoryId)?.services.push(service);
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a._id === UNCATEGORIZED_ID) return 1;
      if (b._id === UNCATEGORIZED_ID) return -1;
      return a.name.localeCompare(b.name);
    });
  }, [services, categoryOptions, t]);

  const realCategoriesCount = groupedCategories.filter(
    (category) => !category.isSynthetic,
  ).length;

  const handleAddNewService = () => {
    setEditingService(null);
    setFormData({
      category: categoryOptions[0]?._id ?? "",
      name: "",
      description: "",
      durationMins: 15,
      price: 0,
      bufferBeforeMins: 0,
      bufferAfterMins: 0,
      isActive: true,
    });
    setError(null);
    setIsServiceDialogOpen(true);
  };

  const handleEditService = (service: Service) => {
    setEditingService(service);

    const apiService = data.find((item) => item._id === service._id);

    setFormData({
      category: service.category ?? "",
      name: service.name,
      description: service.description,
      durationMins: service.durationMins,
      price: service.price,
      bufferBeforeMins: apiService?.bufferBeforeMins ?? 0,
      bufferAfterMins: apiService?.bufferAfterMins ?? 0,
      isActive: service.isActive,
    });

    setError(null);
    setIsServiceDialogOpen(true);
  };

  const handleSaveService = async () => {
    if (
      !formData.category ||
      !formData.name.trim() ||
      formData.durationMins <= 0 ||
      formData.price < 0
    ) {
      setError(
        !formData.category
          ? t("errors.selectCategory")
          : t("errors.requiredFields"),
      );
      return;
    }

    setIsLoadingService(true);
    setError(null);

    try {
      if (editingService) {
        const result = await updateService(editingService._id, formData);

        if (result.error) {
          setError(result.error);
          return;
        }

        setServices((prev) =>
          prev.map((service) =>
            service._id === editingService._id
              ? {
                  ...service,
                  category: formData.category,
                  name: formData.name,
                  description: formData.description,
                  durationMins: formData.durationMins,
                  price: formData.price,
                  isActive: formData.isActive,
                }
              : service,
          ),
        );
      } else {
        const result = await createService({
          category: formData.category,
          name: formData.name,
          description: formData.description,
          durationMins: formData.durationMins,
          price: formData.price,
          bufferBeforeMins: formData.bufferBeforeMins,
          bufferAfterMins: formData.bufferAfterMins,
        });

        if (result.error) {
          setError(result.error);
          return;
        }

        if (result.data) {
          const newService: Service = {
            _id: result.data._id,
            category: getCategoryId(result.data.category) ?? formData.category,
            name: result.data.name,
            description: result.data.description || "",
            durationMins: result.data.durationMins,
            price: result.data.price,
            isActive: result.data.isActive ?? true,
            bookingsCounts: result.data.bookingsCount || 0,
          };

          setServices((prev) => [...prev, newService]);
        }
      }

      setIsServiceDialogOpen(false);
      setEditingService(null);
      setFormData({
        category: "",
        name: "",
        description: "",
        durationMins: 15,
        price: 0,
        bufferBeforeMins: 0,
        bufferAfterMins: 0,
        isActive: true,
      });
      router.refresh();
    } catch {
      setError(t("errors.unexpected"));
    } finally {
      setIsLoadingService(false);
    }
  };

  const handleAddNewCategory = () => {
    setEditingCategory(null);
    setCategoryFormData({
      name: "",
      description: "",
    });
    setCategoryError(null);
    setIsCategoryDialogOpen(true);
  };

  const handleEditCategory = (category: ApiServiceCategory) => {
    if (category._id === UNCATEGORIZED_ID) {
      return;
    }

    setEditingCategory(category);
    setCategoryFormData({
      name: category.name,
      description: category.description || "",
    });
    setCategoryError(null);
    setIsCategoryDialogOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryFormData.name.trim()) {
      setCategoryError(t("errors.categoryName"));
      return;
    }

    setIsLoadingCategory(true);
    setCategoryError(null);

    try {
      if (editingCategory) {
        const result = await updateCategory(editingCategory._id, {
          name: categoryFormData.name.trim(),
          description: categoryFormData.description.trim(),
        });

        if (result.error) {
          setCategoryError(result.error);
          return;
        }

        if (!result.data?._id || !result.data.name) {
          setCategoryError(
            t("errors.categoryUpdateUnexpected"),
          );
          return;
        }

        const updatedCategory = result.data;

        setCategoryOptions((prev) =>
          prev.map((item) =>
            item._id === updatedCategory._id ? updatedCategory : item,
          ),
        );
      } else {
        const result = await createCategory({
          name: categoryFormData.name.trim(),
          description: categoryFormData.description.trim() || undefined,
        });

        if (result.error) {
          setCategoryError(result.error);
          return;
        }

        if (!result.data?._id || !result.data.name) {
          setCategoryError(
            t("errors.categoryCreateUnexpected"),
          );
          return;
        }

        const createdCategory = result.data;

        setCategoryOptions((prev) => {
          if (prev.some((item) => item._id === createdCategory._id)) {
            return prev;
          }

          return [...prev, createdCategory];
        });

        setFormData((prev) => ({
          ...prev,
          category: prev.category || createdCategory._id,
        }));
      }

      setIsCategoryDialogOpen(false);
      setEditingCategory(null);
      setCategoryFormData({
        name: "",
        description: "",
      });
      router.refresh();
    } catch {
      setCategoryError(
        editingCategory
          ? t("errors.categoryUpdateFailed")
          : t("errors.categoryCreateFailed"),
      );
    } finally {
      setIsLoadingCategory(false);
    }
  };

  const handleToggleActive = async (id: string) => {
    setActionLoading(id);
    setError(null);

    try {
      const result = await toggleService(id);

      if (result.error) {
        setError(result.error);
        return;
      }

      setServices((prev) =>
        prev.map((service) =>
          service._id === id
            ? { ...service, isActive: !service.isActive }
            : service,
        ),
      );
      router.refresh();
    } catch {
      setError(t("errors.toggleFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("confirmDelete"))) {
      return;
    }

    setActionLoading(id);
    setError(null);

    try {
      const result = await deleteService(id);

      if (result.error) {
        setError(result.error);
        return;
      }

      setServices((prev) => prev.filter((service) => service._id !== id));
      router.refresh();
    } catch {
      setError(t("errors.deleteFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <CategoryModal
            isDialogOpen={isCategoryDialogOpen}
            setIsDialogOpen={setIsCategoryDialogOpen}
            formData={categoryFormData}
            setFormData={setCategoryFormData}
            handleSave={handleSaveCategory}
            handleAddNew={handleAddNewCategory}
            editingCategoryName={editingCategory?.name ?? null}
            isLoading={isLoadingCategory}
            error={categoryError}
          />

          <ServiceModal
            isDialogOpen={isServiceDialogOpen}
            setIsDialogOpen={setIsServiceDialogOpen}
            editingService={editingService}
            formData={formData}
            setFormData={setFormData}
            handleSave={handleSaveService}
            handleAddNew={handleAddNewService}
            isLoading={isLoadingService}
            error={error}
            categories={categoryOptions}
          />
        </div>
      </motion.div>

      <motion.div
        className="grid grid-cols-3 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {activeServices.length}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.activeServices")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {realCategoriesCount}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.activeCategories")}</p>
        </motion.div>

        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {services.reduce((sum, service) => sum + service.bookingsCounts, 0)}
          </div>
          <p className="text-sm text-muted-foreground">{t("stats.bookingsThisMonth")}</p>
        </motion.div>
      </motion.div>

      {error && (
        <motion.div
          className="rounded-xl border border-destructive/20 bg-destructive/10 px-5 py-3"
          variants={fadeInUp}
        >
          <p className="text-sm text-destructive">{error}</p>
        </motion.div>
      )}

      {groupedCategories.length > 0 ? (
        <motion.div className="space-y-6" variants={staggerContainer}>
          {groupedCategories.map((category) => (
            <motion.div
              key={category._id}
              className="rounded-2xl border border-border bg-card"
              variants={fadeInUp}
            >
              <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      {category.name}
                    </h3>
                    <Badge variant="outline" className="text-xs">
                      {t("categoryServiceCount", {
                        count: category.services.length,
                      })}
                    </Badge>
                    {!category.isSynthetic ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditCategory(category)}
                        className="h-7 gap-1 text-xs"
                      >
                        <Edit size={12} />
                        {t("actions.edit")}
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {category.description || t("description")}
                  </p>
                </div>
              </div>

              {category.services.length > 0 ? (
                <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                  {category.services.map((service, index) => (
                    <motion.div
                      key={`${category._id}-${service._id}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.04 }}
                    >
                      <Card
                        className={`h-full border-border/80 transition-all hover:border-primary/30 ${
                          !service.isActive ? "opacity-60" : ""
                        }`}
                      >
                        <CardContent className="flex h-full flex-col gap-4 p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="truncate text-base font-semibold text-foreground">
                                  {service.name}
                                </h4>
                                {!service.isActive ? (
                                  <Badge variant="outline" className="text-xs">
                                    {t("status.inactive")}
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                {service.description || t("empty.noServicesInCategory")}
                              </p>
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground">
                                  <MoreVertical size={16} />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleEditService(service)}
                                  className="gap-2"
                                >
                                  <Edit size={14} />
                                  {t("actions.edit")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleToggleActive(service._id)}
                                  className="gap-2"
                                  disabled={actionLoading === service._id}
                                >
                                  {actionLoading === service._id ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : service.isActive ? (
                                    <EyeOff size={14} />
                                  ) : (
                                    <Eye size={14} />
                                  )}
                                  {service.isActive
                                    ? t("actions.deactivate")
                                    : t("actions.activate")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDelete(service._id)}
                                  className="gap-2 text-destructive"
                                  disabled={actionLoading === service._id}
                                >
                                  {actionLoading === service._id ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : (
                                    <Trash2 size={14} />
                                  )}
                                  {t("actions.delete")}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-border/70 p-3">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Clock size={14} className="text-primary/60" />
                                {t("duration", { count: service.durationMins })}
                              </div>
                              <p className="mt-2 text-sm font-semibold text-foreground">
                                {service.durationMins} min
                              </p>
                            </div>
                            <div className="rounded-xl border border-border/70 p-3">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <DollarSign size={14} className="text-success/60" />
                                {t("stats.activeServices")}
                              </div>
                              <p className="mt-2 text-sm font-semibold text-foreground">
                                {new Intl.NumberFormat(locale, {
                                  style: "currency",
                                  currency: "USD",
                                }).format(service.price)}
                              </p>
                            </div>
                            <div className="rounded-xl border border-border/70 p-3">
                              <div className="text-xs text-muted-foreground">
                                {t("stats.bookingsThisMonth")}
                              </div>
                              <p className="mt-2 text-sm font-semibold text-foreground">
                                {service.bookingsCounts}
                              </p>
                            </div>
                          </div>

                          <div className="mt-auto flex items-center justify-between gap-3">
                            <div className="text-sm text-muted-foreground">
                              {service.isActive
                                ? t("actions.deactivate")
                                : t("actions.activate")}
                            </div>
                            <Switch
                              checked={service.isActive}
                              onCheckedChange={() => handleToggleActive(service._id)}
                              disabled={actionLoading === service._id}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-5 text-sm text-muted-foreground">
                  {t("empty.noServicesInCategory")}
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          className="rounded-2xl border border-border bg-card p-12 text-center"
          variants={fadeInUp}
        >
          <p className="text-muted-foreground">{t("empty.noCategories")}</p>
        </motion.div>
      )}
    </motion.div>
  );
}
