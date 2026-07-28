"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CustomerDetailModal from "./CustomerDetailModal";
import CustomerFormModal from "./CustomerFormModal";
import { ApiCustomer } from "@/types/customer";
import {
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "@/actions/customer-actions";

type CustomerInput = {
  name: string;
  mobile_number: string;
  email: string;
  vip: boolean;
};

export default function CustomersClient({
  data,
  onCreateCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onSaveCustomerNotes,
}: {
  data: ApiCustomer[];
  onCreateCustomer?: (input: CustomerInput) => Promise<ApiCustomer | void>;
  onUpdateCustomer?: (
    customerId: string,
    input: CustomerInput,
  ) => Promise<ApiCustomer | void>;
  onDeleteCustomer?: (customerId: string) => Promise<void>;
  onSaveCustomerNotes?: (
    customerId: string,
    notes: string,
  ) => Promise<ApiCustomer | void>;
}) {
  const t = useTranslations("DashboardCustomers");
  const locale = useLocale();
  const [customers, setCustomers] = useState<ApiCustomer[]>(data);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<ApiCustomer | null>(
    null,
  );
  const [formData, setFormData] = useState<{
    name: string;
    mobile_number: string;
    email: string;
    vip: boolean;
  }>({
    name: "",
    mobile_number: "",
    email: "",
    vip: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.mobile_number.includes(searchQuery) ||
      customer.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Pagination calculations
  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / itemsPerPage),
  );
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  // Reset to first page when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Ensure current page is valid when filtered length changes
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const openCustomerDetail = (customer: ApiCustomer) => {
    setSelectedCustomerId(customer._id);
    setIsDetailOpen(true);
  };

  const handleAddNew = () => {
    setEditingCustomer(null);
    setFormData({ name: "", mobile_number: "", email: "", vip: false });
    setError(null);
    setIsFormOpen(true);
  };

  const handleEdit = (customer: ApiCustomer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      mobile_number: customer.mobile_number,
      email: customer.email,
      vip: customer.vip,
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleSave = async () => {
    if (
      !formData.name.trim() ||
      !formData.mobile_number.trim() ||
      !formData.email.trim()
    ) {
      setError(t("errors.requiredFields"));
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (editingCustomer) {
        // Update existing customer
        const result = onUpdateCustomer
          ? await onUpdateCustomer(editingCustomer._id, {
              name: formData.name,
              mobile_number: formData.mobile_number,
              email: formData.email,
              vip: formData.vip,
            })
          : await updateCustomer(editingCustomer._id, {
              name: formData.name,
              mobile_number: formData.mobile_number,
              email: formData.email,
              vip: formData.vip,
            });

        if (result && typeof result === "object" && "error" in result) {
          setError(
            typeof result.error === "string"
              ? result.error
              : t("errors.unexpected"),
          );
          setIsLoading(false);
          return;
        }

        // Update local state
        setCustomers(
          customers.map((c) =>
            c._id === editingCustomer._id
              ? result && typeof result === "object" && "_id" in result
                ? (result as ApiCustomer)
                : { ...c, ...formData }
              : c,
          ),
        );
      } else {
        // Create new customer
        const result = onCreateCustomer
          ? await onCreateCustomer({
              name: formData.name,
              mobile_number: formData.mobile_number,
              email: formData.email,
              vip: formData.vip,
            })
          : await createCustomer({
              name: formData.name,
              mobile_number: formData.mobile_number,
              email: formData.email,
              vip: formData.vip,
            });

        if (result && typeof result === "object" && "error" in result) {
          setError(
            typeof result.error === "string"
              ? result.error
              : t("errors.unexpected"),
          );
          setIsLoading(false);
          return;
        }

        // Add new customer to local state
        if (
          result &&
          typeof result === "object" &&
          "data" in result &&
          result.data
        ) {
          setCustomers([...customers, result.data]);
        } else if (result && typeof result === "object" && "_id" in result) {
          setCustomers([...customers, result as ApiCustomer]);
        }
      }

      setIsFormOpen(false);
      setFormData({ name: "", mobile_number: "", email: "", vip: false });
      setEditingCustomer(null);
    } catch {
      setError(t("errors.unexpected"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("confirmDelete"))) {
      return;
    }

    setActionLoading(id);
    setError(null);

    try {
      const result = onDeleteCustomer
        ? await onDeleteCustomer(id)
        : await deleteCustomer(id);

      if (result && typeof result === "object" && "error" in result) {
        setError(
          typeof result.error === "string"
            ? result.error
            : t("errors.deleteFailed"),
        );
        setActionLoading(null);
        return;
      }

      // Remove from local state
      setCustomers(customers.filter((c) => c._id !== id));
    } catch {
      setError(t("errors.deleteFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium text-foreground">
            {t("heading")}
          </h1>
          <p className="text-muted-foreground mt-1">{t("description")}</p>
        </div>

        <CustomerFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setError(null);
          }}
          editingCustomer={editingCustomer}
          formData={formData}
          setFormData={setFormData}
          handleSave={handleSave}
          handleAddNew={handleAddNew}
          isLoading={isLoading}
          error={error}
        />
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {customers.length}
          </div>
          <p className="text-sm text-muted-foreground">
            {t("stats.totalCustomers")}
          </p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {
              customers.filter(
                (c) =>
                  c.lastVisit &&
                  new Date(c.lastVisit) >
                    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              ).length
            }
          </div>
          <p className="text-sm text-muted-foreground">
            {t("stats.active30Days")}
          </p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {customers.length > 0
              ? Math.round(
                  customers.reduce((sum, c) => sum + (c.totalVisits || 0), 0) /
                    customers.length,
                )
              : 0}
          </div>
          <p className="text-sm text-muted-foreground">
            {t("stats.avgVisits")}
          </p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
        >
          <div className="text-2xl font-medium text-foreground">
            {formatCurrency(
              customers.length > 0
                ? Math.round(
                    customers.reduce(
                      (sum, c) => sum + (c.totalAmountSpent || 0),
                      0,
                    ) / customers.length,
                  )
                : 0,
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {t("stats.avgLifetimeValue")}
          </p>
        </motion.div>
      </div>

      {/* Customer list */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                  {t("table.customer")}
                </th>
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                  {t("table.contact")}
                </th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">
                  {t("table.visits")}
                </th>
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                  {t("table.lastVisit")}
                </th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">
                  {t("table.totalSpent")}
                </th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedCustomers.map((customer) => (
                <tr
                  key={customer._id}
                  className="hover:bg-secondary/30 transition-colors cursor-pointer"
                  onClick={() => openCustomerDetail(customer)}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-medium text-foreground">
                          {customer.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {customer.vip && (
                            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs mr-2">
                              {t("vip")}
                            </span>
                          )}
                          {t("memberSince", {
                            date: customer.createdAt
                              ? formatDate(customer.createdAt)
                              : t("notAvailable"),
                          })}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm text-foreground">
                      {customer.mobile_number}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {customer.email}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="text-sm font-medium text-foreground">
                      {customer.totalVisits || 0}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm text-muted-foreground">
                      {customer.lastVisit
                        ? formatDate(customer.lastVisit)
                        : t("never")}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="text-sm font-medium text-foreground">
                      {formatCurrency(customer.totalAmountSpent || 0)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        asChild
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button className="p-1 text-muted-foreground hover:text-foreground transition-colors">
                          <MoreVertical size={16} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2">
                          <Eye size={14} />
                          {t("actions.viewDetails")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="gap-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(customer);
                          }}
                        >
                          <Edit size={14} />
                          {t("actions.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="gap-2 text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(customer._id);
                          }}
                          disabled={actionLoading === customer._id}
                        >
                          {actionLoading === customer._id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          {t("actions.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {filteredCustomers.length > itemsPerPage && (
          <div className="px-5 py-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("pagination.showing", {
                start: startIndex + 1,
                end: Math.min(endIndex, filteredCustomers.length),
                total: filteredCustomers.length,
              })}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-md border border-border hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={16} className="text-muted-foreground" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-md text-sm font-medium transition-all ${
                        currentPage === page
                          ? "bg-primary text-primary-foreground"
                          : "border border-border hover:border-primary/50 hover:bg-primary/5 text-foreground"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-md border border-border hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer Detail Modal */}
      <CustomerDetailModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedCustomerId(null);
        }}
        customerId={selectedCustomerId}
        customer={
          customers.find((customer) => customer._id === selectedCustomerId) ??
          null
        }
        onSaveNotes={onSaveCustomerNotes}
      />
    </motion.div>
  );
}
