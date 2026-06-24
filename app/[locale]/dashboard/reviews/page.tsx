"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Star,
  MessageSquare,
  ThumbsUp,
  TrendingUp,
  Flag,
  Reply,
  ExternalLink,
  Search,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

interface Review {
  id: number;
  customerName: string;
  customerAvatar: string;
  rating: number;
  date: string;
  service: string;
  staff: string;
  content: string;
  source: "google" | "yelp" | "internal" | "facebook";
  status: "pending" | "responded" | "flagged";
  response?: string;
  sentiment: "positive" | "neutral" | "negative";
  helpful: number;
}

const mockReviews: Review[] = [
  {
    id: 1,
    customerName: "Marcus Johnson",
    customerAvatar: "MJ",
    rating: 5,
    date: "2025-01-12",
    service: "Haircut + Beard",
    staff: "James Wilson",
    content:
      "Absolutely amazing experience! James really knows his craft. The fade was perfect and the beard lineup was on point. Will definitely be back!",
    source: "google",
    status: "responded",
    response:
      "Thank you so much, Marcus! We appreciate your kind words. See you next time!",
    sentiment: "positive",
    helpful: 12,
  },
  {
    id: 2,
    customerName: "Sarah Lee",
    customerAvatar: "SL",
    rating: 4,
    date: "2025-01-11",
    service: "Full Service",
    staff: "Maria Garcia",
    content:
      "Great haircut and the atmosphere is really nice. Only reason for 4 stars is the wait time was a bit longer than expected, but the service was worth it.",
    source: "yelp",
    status: "pending",
    sentiment: "positive",
    helpful: 5,
  },
  {
    id: 3,
    customerName: "David Kim",
    customerAvatar: "DK",
    rating: 2,
    date: "2025-01-10",
    service: "Haircut",
    staff: "Mike Chen",
    content:
      "Disappointed with my haircut. It wasn't what I asked for and the barber seemed rushed. Expected better for the price.",
    source: "google",
    status: "flagged",
    sentiment: "negative",
    helpful: 3,
  },
  {
    id: 4,
    customerName: "Emily Chen",
    customerAvatar: "EC",
    rating: 5,
    date: "2025-01-09",
    service: "Styling",
    staff: "Maria Garcia",
    content:
      "Maria is the best stylist I've ever had! She really listens to what you want and delivers every time. The products they use are also top quality.",
    source: "internal",
    status: "responded",
    response:
      "Emily, thank you for the wonderful review! Maria loves working with you!",
    sentiment: "positive",
    helpful: 8,
  },
  {
    id: 5,
    customerName: "Alex Rivera",
    customerAvatar: "AR",
    rating: 3,
    date: "2025-01-08",
    service: "Beard Trim",
    staff: "James Wilson",
    content:
      "It was okay. Nothing special but got the job done. Might try a different place next time.",
    source: "facebook",
    status: "pending",
    sentiment: "neutral",
    helpful: 1,
  },
];

const ratingDistribution = [
  { stars: 5, count: 124, percentage: 62 },
  { stars: 4, count: 48, percentage: 24 },
  { stars: 3, count: 16, percentage: 8 },
  { stars: 2, count: 8, percentage: 4 },
  { stars: 1, count: 4, percentage: 2 },
];

const sourceIcons = {
  google: "🔍",
  yelp: "📱",
  internal: "🏠",
  facebook: "👥",
};

export default function Reviews() {
  const t = useTranslations("DashboardReviews");
  const locale = useLocale();
  const [reviews, setReviews] = useState<Review[]>(mockReviews);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [isReplyDialogOpen, setIsReplyDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      review.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      review.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRating =
      filterRating === "all" || review.rating === parseInt(filterRating);
    const matchesStatus =
      filterStatus === "all" || review.status === filterStatus;
    return matchesSearch && matchesRating && matchesStatus;
  });

  const avgRating =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const totalReviews = reviews.length;
  const positiveReviews = reviews.filter(
    (r) => r.sentiment === "positive"
  ).length;
  const pendingReviews = reviews.filter((r) => r.status === "pending").length;

  const openReplyDialog = (review: Review) => {
    setSelectedReview(review);
    setReplyText(review.response || "");
    setIsReplyDialogOpen(true);
  };

  const submitReply = () => {
    if (selectedReview) {
      setReviews(
        reviews.map((r) =>
          r.id === selectedReview.id
            ? { ...r, response: replyText, status: "responded" as const }
            : r
        )
      );
      setIsReplyDialogOpen(false);
      setSelectedReview(null);
      setReplyText("");
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {/* Header */}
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
        <Button
          variant="outline"
          className="hover:border-primary/50 transition-colors"
        >
          <ExternalLink size={16} className="mr-2" />
          {t("actions.connectPlatforms")}
        </Button>
      </motion.div>

      {/* Overview Stats */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Star size={18} className="text-primary fill-primary" />
            <span className="text-sm text-muted-foreground">
              {t("stats.averageRating")}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {avgRating.toFixed(1)}
            </span>
            <span className="text-sm text-muted-foreground">/ 5</span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare size={18} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("stats.totalReviews")}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-medium text-foreground">
              {totalReviews}
            </span>
            <span className="text-xs text-success flex items-center">
              <TrendingUp size={12} className="mr-1" />
              +12%
            </span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <ThumbsUp size={18} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("stats.positive")}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-medium text-success">
              {Math.round((positiveReviews / totalReviews) * 100)}%
            </span>
          </div>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all"
          variants={fadeInUp}
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={18} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("stats.pendingReply")}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-medium text-warning">
              {pendingReviews}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Rating Distribution */}
      <motion.div
        className="bg-card rounded-xl border border-border p-5"
        variants={fadeInUp}
      >
        <h3 className="text-lg font-medium text-foreground mb-4">
          {t("ratingDistribution")}
        </h3>
        <div className="space-y-3">
          {ratingDistribution.map((item, index) => (
            <motion.div
              key={item.stars}
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex items-center gap-1 w-16">
                <span className="text-sm text-foreground">{item.stars}</span>
                <Star size={14} className="text-primary fill-primary" />
              </div>
              <Progress value={item.percentage} className="flex-1 h-2" />
              <span className="text-sm text-muted-foreground w-12 text-right">
                {item.count}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="flex flex-col sm:flex-row gap-4"
        variants={fadeInUp}
      >
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("filters.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterRating} onValueChange={setFilterRating}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder={t("filters.rating")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allRatings")}</SelectItem>
            <SelectItem value="5">{t("filters.stars", { count: 5 })}</SelectItem>
            <SelectItem value="4">{t("filters.stars", { count: 4 })}</SelectItem>
            <SelectItem value="3">{t("filters.stars", { count: 3 })}</SelectItem>
            <SelectItem value="2">{t("filters.stars", { count: 2 })}</SelectItem>
            <SelectItem value="1">{t("filters.stars", { count: 1 })}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder={t("filters.status")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allStatus")}</SelectItem>
            <SelectItem value="pending">{t("status.pending")}</SelectItem>
            <SelectItem value="responded">{t("status.responded")}</SelectItem>
            <SelectItem value="flagged">{t("status.flagged")}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Reviews List */}
      <motion.div className="space-y-4" variants={staggerContainer}>
        {filteredReviews.map((review, index) => (
          <motion.div
            key={review.id}
            className={`bg-card rounded-xl border p-5 hover:border-primary/30 transition-all ${
              review.status === "flagged"
                ? "border-destructive/50"
                : "border-border"
            }`}
            variants={fadeInUp}
            whileHover={{ y: -2 }}
          >
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Customer Info */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-sm text-primary shrink-0">
                  {review.customerAvatar}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium text-foreground">
                      {review.customerName}
                    </span>
                    <span className="text-lg">
                      {sourceIcons[review.source]}
                    </span>
                    {review.status === "flagged" && (
                      <Badge variant="destructive" className="text-xs">
                        {t("status.flagged")}
                      </Badge>
                    )}
                    {review.status === "responded" && (
                      <Badge className="bg-success/10 text-success text-xs border-success/20">
                        <CheckCircle size={12} className="mr-1" />
                        {t("status.responded")}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={
                            i < review.rating
                              ? "text-primary fill-primary"
                              : "text-muted-foreground"
                          }
                        />
                      ))}
                    </div>
                    <span>-</span>
                    <span>{formatDate(review.date)}</span>
                    <span>-</span>
                    <span>{review.service}</span>
                    <span>-</span>
                    <span>{t("withStaff", { staff: review.staff })}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-start gap-2 sm:ml-auto shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openReplyDialog(review)}
                  className="hover:border-primary/50"
                >
                  <Reply size={14} className="mr-1" />
                  {t("actions.reply")}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical size={14} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <ThumbsUp size={14} className="mr-2" />
                      {t("actions.markHelpful")}
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <Flag size={14} className="mr-2" />
                      {t("actions.flagReview")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Review Content */}
            <p className="text-foreground mt-4 leading-relaxed">
              {review.content}
            </p>

            {/* Response */}
            {review.response && (
              <div className="mt-4 p-4 rounded-lg bg-gradient-to-r from-primary/5 to-transparent border-l-2 border-primary">
                <p className="text-sm font-medium text-foreground mb-1">
                  {t("yourResponse")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {review.response}
                </p>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
              <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <ThumbsUp size={14} />
                <span>{t("foundHelpful", { count: review.helpful })}</span>
              </button>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Reply Dialog */}
      <Dialog open={isReplyDialogOpen} onOpenChange={setIsReplyDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("replyDialog.title")}</DialogTitle>
          </DialogHeader>
          {selectedReview && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-foreground">
                    {selectedReview.customerName}
                  </span>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={
                          i < selectedReview.rating
                            ? "text-primary fill-primary"
                            : "text-muted-foreground"
                        }
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {selectedReview.content}
                </p>
              </div>
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={t("replyDialog.placeholder")}
                rows={4}
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsReplyDialogOpen(false)}
            >
              {t("actions.cancel")}
            </Button>
            <Button
              onClick={submitReply}
              disabled={!replyText.trim()}
              className="bg-gradient-to-r from-primary to-accent"
            >
              {t("actions.sendReply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
