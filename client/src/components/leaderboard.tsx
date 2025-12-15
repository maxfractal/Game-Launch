import { useState, useEffect } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { ChevronUp, ChevronDown, Flame, TrendingUp, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLeaderboard, vote, type LeaderboardItem } from "@/lib/api";
import { Link } from "wouter";

export function DeveloperLeaderboard() {
  const queryClient = useQueryClient();
  const [votingId, setVotingId] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: getLeaderboard,
    refetchInterval: 30000,
  });

  const voteMutation = useMutation({
    mutationFn: ({ ideaId, direction }: { ideaId: string; direction: "up" | "down" }) => 
      vote(ideaId, direction),
    onMutate: async ({ ideaId, direction }) => {
      setVotingId(ideaId);
      await queryClient.cancelQueries({ queryKey: ["leaderboard"] });
      
      const previous = queryClient.getQueryData<LeaderboardItem[]>(["leaderboard"]);
      
      queryClient.setQueryData<LeaderboardItem[]>(["leaderboard"], (old) => {
        if (!old) return old;
        return old.map((item) => {
          if (item.id !== ideaId) return item;
          
          let newUpvotes = item.upvotes;
          let newDownvotes = item.downvotes;
          let newUserVote: "up" | "down" | null = direction;
          
          if (item.userVote === direction) {
            newUserVote = null;
            if (direction === "up") newUpvotes--;
            else newDownvotes--;
          } else if (item.userVote) {
            if (direction === "up") {
              newUpvotes++;
              newDownvotes--;
            } else {
              newDownvotes++;
              newUpvotes--;
            }
          } else {
            if (direction === "up") newUpvotes++;
            else newDownvotes++;
          }
          
          return {
            ...item,
            upvotes: Math.max(0, newUpvotes),
            downvotes: Math.max(0, newDownvotes),
            score: Math.max(0, newUpvotes) - Math.max(0, newDownvotes),
            userVote: newUserVote,
          };
        }).sort((a, b) => b.score - a.score || b.heatIndex - a.heatIndex);
      });
      
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["leaderboard"], context.previous);
      }
    },
    onSettled: () => {
      setVotingId(null);
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
  });

  if (isLoading) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="glass-card p-8 rounded-3xl border border-white/5 text-center">
            <div className="text-xl font-display animate-pulse">Loading leaderboard...</div>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold font-display mb-2">Developer Leaderboard</h2>
            <p className="text-muted-foreground">Top ideas by Heat Index momentum</p>
          </div>
          <div className="glass-card p-12 rounded-3xl border border-white/5 text-center">
            <Flame className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-display font-bold mb-2">No ideas yet</h3>
            <p className="text-muted-foreground mb-6">Be the first to validate your game concept!</p>
            <Link href="/validate">
              <Button className="bg-gradient-primary text-white">Submit an Idea</Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16" aria-labelledby="leaderboard-heading">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8">
          <h2 id="leaderboard-heading" className="text-3xl font-bold font-display mb-2">Developer Leaderboard</h2>
          <p className="text-muted-foreground">Top ideas by Heat Index momentum</p>
        </div>

        <div className="glass-card rounded-3xl border border-white/5 overflow-hidden">
          <div className="divide-y divide-white/5">
            <AnimatePresence mode="popLayout">
              {items.map((item, index) => (
                <LeaderboardRow
                  key={item.id}
                  item={{ ...item, rank: index + 1 }}
                  onVote={(direction) => voteMutation.mutate({ ideaId: item.id, direction })}
                  isUpdating={votingId === item.id}
                />
              ))}
            </AnimatePresence>
          </div>
          
          <div className="p-4 border-t border-white/5 flex justify-between items-center">
            <Link href="/ideas" className="text-sm text-muted-foreground hover:text-primary transition-colors cursor-pointer">
              View all ideas
            </Link>
            <Link href="/validate" className="text-sm text-primary hover:underline cursor-pointer flex items-center gap-1">
              Submit an idea <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

interface LeaderboardRowProps {
  item: LeaderboardItem;
  onVote: (direction: "up" | "down") => void;
  isUpdating: boolean;
}

function LeaderboardRow({ item, onVote, isUpdating }: LeaderboardRowProps) {
  const isTop3 = item.rank <= 3;
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="p-4 md:p-6 hover:bg-white/3 transition-colors"
      data-testid={`leaderboard-row-${item.id}`}
    >
      <div className="flex items-center gap-4">
        {/* Rank Badge */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
          isTop3 
            ? "bg-gradient-primary text-white shadow-lg shadow-orange-500/30" 
            : "bg-white/5 text-muted-foreground"
        }`}>
          #{item.rank}
        </div>

        {/* Idea Info */}
        <div className="flex-1 min-w-0">
          <Link href={`/validations/${item.id}`}>
            <h3 className="font-bold text-white hover:text-primary transition-colors cursor-pointer truncate text-sm md:text-base" data-testid={`leaderboard-title-${item.id}`}>
              {item.title}
            </h3>
          </Link>
          <p className="text-xs md:text-sm text-muted-foreground truncate">{item.description}</p>
        </div>

        {/* Heat Index Pill */}
        <div className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
          <Flame className="w-3 h-3 text-primary fill-primary" />
          <span className="text-sm font-bold text-primary" data-testid={`leaderboard-heat-${item.id}`}>{item.heatIndex}/5</span>
        </div>

        {/* Vote Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onVote("up")}
            disabled={isUpdating}
            className={`p-2 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 ${
              item.userVote === "up" 
                ? "bg-green-500/20 text-green-400" 
                : "hover:bg-white/10 text-muted-foreground hover:text-white"
            }`}
            aria-label={`Upvote idea: ${item.title}`}
            data-testid={`button-upvote-${item.id}`}
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          
          <motion.span 
            key={item.score}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className="w-8 text-center text-sm font-bold"
            data-testid={`leaderboard-score-${item.id}`}
          >
            {item.score}
          </motion.span>
          
          <button
            onClick={() => onVote("down")}
            disabled={isUpdating}
            className={`p-2 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 ${
              item.userVote === "down" 
                ? "bg-red-500/20 text-red-400" 
                : "hover:bg-white/10 text-muted-foreground hover:text-white"
            }`}
            aria-label={`Downvote idea: ${item.title}`}
            data-testid={`button-downvote-${item.id}`}
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        {/* Trend Badge (for top items) */}
        {isTop3 && (
          <div className="hidden lg:flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-500/10 text-green-400 border border-green-500/20">
            <TrendingUp className="w-3 h-3" />
            <span>Trending</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
