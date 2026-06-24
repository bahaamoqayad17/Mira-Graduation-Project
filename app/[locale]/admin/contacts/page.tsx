"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Mail,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  MessageSquare,
  Building2,
  HelpCircle,
  Send,
  Archive,
  Star,
  StarOff,
} from "lucide-react";
import { useTranslations } from "next-intl";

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

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  company: string | null;
  subject: "sales" | "support" | "demo" | "partnership" | "other";
  message: string;
  status: "new" | "read" | "replied" | "archived";
  starred: boolean;
  createdAt: string;
  repliedAt: string | null;
}

const mockMessages: ContactMessage[] = [
  {
    id: "MSG-001",
    name: "Sarah Johnson",
    email: "sarah@stylestudio.com",
    company: "Style Studio",
    subject: "demo",
    message:
      "Hi, I am interested in seeing a demo of Lucien AI for my hair salon. We have 5 stylists and are looking to automate our booking process. When would be a good time for a call?",
    status: "new",
    starred: true,
    createdAt: "2024-01-15T14:30:00",
    repliedAt: null,
  },
  {
    id: "MSG-002",
    name: "Michael Chen",
    email: "mchen@techcorp.io",
    company: "TechCorp",
    subject: "partnership",
    message:
      "We are building a platform for local businesses and would love to explore integration opportunities with Lucien AI. Please let us know if you are open to partnerships.",
    status: "read",
    starred: false,
    createdAt: "2024-01-15T11:20:00",
    repliedAt: null,
  },
  {
    id: "MSG-003",
    name: "Emily Rodriguez",
    email: "emily@wellnesscenter.com",
    company: "Wellness Center",
    subject: "support",
    message:
      "I am having trouble connecting my Google Calendar to the system. The sync button is not working. Can you please help?",
    status: "replied",
    starred: false,
    createdAt: "2024-01-14T16:45:00",
    repliedAt: "2024-01-14T18:30:00",
  },
  {
    id: "MSG-004",
    name: "David Park",
    email: "david@barberking.com",
    company: "Barber King",
    subject: "sales",
    message:
      "What is the pricing for a business with 10+ staff members? Do you offer any volume discounts?",
    status: "replied",
    starred: true,
    createdAt: "2024-01-14T09:15:00",
    repliedAt: "2024-01-14T10:00:00",
  },
  {
    id: "MSG-005",
    name: "Lisa Thompson",
    email: "lisa@gmail.com",
    company: null,
    subject: "other",
    message:
      "I am a beauty blogger and would love to feature Lucien AI in my next article. Do you have any press materials available?",
    status: "archived",
    starred: false,
    createdAt: "2024-01-13T14:00:00",
    repliedAt: "2024-01-13T16:30:00",
  },
];

export default function AdminContacts() {
  const t = useTranslations("AdminContacts");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(
    null
  );
  const [replyText, setReplyText] = useState("");
  const [messages, setMessages] = useState(mockMessages);

  const getSubjectBadge = (subject: ContactMessage["subject"]) => {
    const config = {
      sales: {
        icon: Building2,
        class: "bg-success/10 text-success",
      },
      support: {
        icon: HelpCircle,
        class: "bg-warning/10 text-warning",
      },
      demo: {
        icon: MessageSquare,
        class: "bg-primary/10 text-primary",
      },
      partnership: {
        icon: Building2,
        class: "bg-secondary text-secondary-foreground",
      },
      other: {
        icon: Mail,
        class: "bg-muted text-muted-foreground",
      },
    };
    const { icon: Icon, class: className } = config[subject];
    return (
      <Badge className={className}>
        <Icon size={12} className="mr-1" />
        {t(`subjects.${subject}`)}
      </Badge>
    );
  };

  const getStatusBadge = (status: ContactMessage["status"]) => {
    const config = {
      new: { icon: Clock, class: "bg-primary text-primary-foreground" },
      read: { icon: Eye, class: "bg-warning/10 text-warning" },
      replied: { icon: CheckCircle2, class: "bg-success/10 text-success" },
      archived: { icon: Archive, class: "bg-muted text-muted-foreground" },
    };
    const { icon: Icon, class: className } = config[status];
    return (
      <Badge className={className}>
        <Icon size={12} className="mr-1" />
        {t(`status.${status}`)}
      </Badge>
    );
  };

  const stats = {
    total: messages.length,
    new: messages.filter((m) => m.status === "new").length,
    pending: messages.filter((m) => m.status === "read").length,
    replied: messages.filter((m) => m.status === "replied").length,
  };

  const filteredMessages = messages.filter((msg) => {
    const matchesSearch =
      msg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || msg.status === statusFilter;
    const matchesSubject =
      subjectFilter === "all" || msg.subject === subjectFilter;
    return matchesSearch && matchesStatus && matchesSubject;
  });

  const handleOpenMessage = (message: ContactMessage) => {
    setSelectedMessage(message);
    if (message.status === "new") {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id ? { ...m, status: "read" as const } : m
        )
      );
    }
  };

  const handleReply = () => {
    if (selectedMessage && replyText.trim()) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === selectedMessage.id
            ? {
                ...m,
                status: "replied" as const,
                repliedAt: new Date().toISOString(),
              }
            : m
        )
      );
      setReplyText("");
      setSelectedMessage(null);
    }
  };

  const toggleStar = (messageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, starred: !m.starred } : m))
    );
  };

  const handleArchive = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, status: "archived" as const } : m
      )
    );
    setSelectedMessage(null);
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {/* Header */}
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-semibold text-foreground">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("subtitle")}
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        {[
          {
            label: t("stats.total"),
            value: stats.total,
            icon: Mail,
            color: "primary",
          },
          { label: t("stats.new"), value: stats.new, icon: Clock, color: "primary" },
          {
            label: t("stats.pending"),
            value: stats.pending,
            icon: Eye,
            color: "warning",
          },
          {
            label: t("stats.replied"),
            value: stats.replied,
            icon: CheckCircle2,
            color: "success",
          },
        ].map((stat, index) => (
          <motion.div key={stat.label} variants={fadeInUp}>
            <Card className="hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {stat.label}
                    </p>
                    <p
                      className={`text-2xl font-semibold ${
                        stat.color === "warning"
                          ? "text-warning"
                          : stat.color === "success"
                          ? "text-success"
                          : ""
                      }`}
                    >
                      {stat.value}
                    </p>
                  </div>
                  <div className={`p-2 rounded-lg bg-${stat.color}/10`}>
                    <stat.icon size={20} className={`text-${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeInUp}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t("filters.searchPlaceholder")}
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px]">
                    <Filter size={14} className="mr-2" />
                    <SelectValue placeholder={t("filters.status")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filters.allStatus")}</SelectItem>
                    <SelectItem value="new">{t("status.new")}</SelectItem>
                    <SelectItem value="read">{t("status.read")}</SelectItem>
                    <SelectItem value="replied">{t("status.replied")}</SelectItem>
                    <SelectItem value="archived">{t("status.archived")}</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder={t("filters.subject")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filters.allSubjects")}</SelectItem>
                    <SelectItem value="sales">{t("subjects.sales")}</SelectItem>
                    <SelectItem value="support">{t("subjects.support")}</SelectItem>
                    <SelectItem value="demo">{t("subjects.demo")}</SelectItem>
                    <SelectItem value="partnership">{t("subjects.partnership")}</SelectItem>
                    <SelectItem value="other">{t("subjects.other")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Messages Table */}
      <motion.div variants={fadeInUp}>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-primary/5 to-transparent">
                    <TableHead className="w-[40px]"></TableHead>
                    <TableHead>{t("table.columns.from")}</TableHead>
                    <TableHead>{t("table.columns.subject")}</TableHead>
                    <TableHead>{t("table.columns.message")}</TableHead>
                    <TableHead>{t("table.columns.status")}</TableHead>
                    <TableHead>{t("table.columns.date")}</TableHead>
                    <TableHead className="text-right">{t("table.columns.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMessages.map((message, index) => (
                    <motion.tr
                      key={message.id}
                      className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                        message.status === "new" ? "bg-primary/5" : ""
                      }`}
                      onClick={() => handleOpenMessage(message)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <TableCell>
                        <button
                          onClick={(e) => toggleStar(message.id, e)}
                          className="text-muted-foreground hover:text-warning transition-colors"
                        >
                          {message.starred ? (
                            <Star
                              size={16}
                              className="fill-warning text-warning"
                            />
                          ) : (
                            <StarOff size={16} />
                          )}
                        </button>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p
                            className={`font-medium ${
                              message.status === "new"
                                ? "text-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {message.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {message.email}
                          </p>
                          {message.company && (
                            <p className="text-xs text-muted-foreground">
                              {message.company}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getSubjectBadge(message.subject)}</TableCell>
                      <TableCell>
                        <p className="text-sm text-muted-foreground truncate max-w-[250px]">
                          {message.message}
                        </p>
                      </TableCell>
                      <TableCell>{getStatusBadge(message.status)}</TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {new Date(message.createdAt).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenMessage(message);
                          }}
                        >
                          <Eye size={14} className="mr-1" />
                          {t("table.view")}
                        </Button>
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Message Detail Dialog */}
      <Dialog
        open={!!selectedMessage}
        onOpenChange={() => setSelectedMessage(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("detail.title")}</DialogTitle>
          </DialogHeader>
          {selectedMessage && (
            <div className="space-y-6">
              {/* Sender Info */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-primary font-medium">
                    {selectedMessage.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{selectedMessage.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedMessage.email}
                    </p>
                    {selectedMessage.company && (
                      <p className="text-sm text-muted-foreground">
                        {selectedMessage.company}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2 mb-1">
                    {getSubjectBadge(selectedMessage.subject)}
                    {getStatusBadge(selectedMessage.status)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(selectedMessage.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Message */}
              <div className="p-4 rounded-lg bg-gradient-to-r from-secondary to-secondary/50">
                <p className="text-foreground whitespace-pre-wrap">
                  {selectedMessage.message}
                </p>
              </div>

              {/* Reply Section */}
              {selectedMessage.status !== "archived" && (
                <div className="space-y-3">
                  <label className="text-sm font-medium">{t("detail.replyLabel")}</label>
                  <Textarea
                    placeholder={t("detail.replyPlaceholder")}
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="flex justify-between">
                    <Button
                      variant="outline"
                      onClick={() => handleArchive(selectedMessage.id)}
                    >
                      <Archive size={14} className="mr-2" />
                      {t("detail.archive")}
                    </Button>
                    <Button
                      onClick={handleReply}
                      disabled={!replyText.trim()}
                      className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
                    >
                      <Send size={14} className="mr-2" />
                      {t("detail.send")}
                    </Button>
                  </div>
                </div>
              )}

              {selectedMessage.repliedAt && (
                <p className="text-sm text-muted-foreground text-center">
                  {t("detail.repliedOn", { date: new Date(selectedMessage.repliedAt).toLocaleString() })}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
