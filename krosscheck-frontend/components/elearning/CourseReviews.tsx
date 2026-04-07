'use client'

import { useState, useEffect } from 'react'
import { coursesService, CourseReview, ReviewStatistics } from '@/lib/services/courses.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Star, StarHalf, Edit2, Trash2, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface CourseReviewsProps {
  courseId: string
  orgId: string
  isEnrolled: boolean
}

function StarRating({ rating, onRatingChange, size = 'md' }: {
  rating: number
  onRatingChange?: (rating: number) => void
  size?: 'sm' | 'md' | 'lg'
}) {
  const sizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' }
  const sizeClass = sizes[size]

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onRatingChange?.(star)}
          className={!onRatingChange ? 'cursor-default' : 'hover:scale-110 transition-transform'}
          disabled={!onRatingChange}
        >
          <Star
            className={`${sizeClass} ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : star - 0.5 <= rating
                ? 'fill-yellow-400/50 text-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase()
}

export function CourseReviews({ courseId, orgId, isEnrolled }: CourseReviewsProps) {
  const { toast } = useToast()
  const [reviews, setReviews] = useState<CourseReview[]>([])
  const [statistics, setStatistics] = useState<ReviewStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filterRating, setFilterRating] = useState<string>('all')
  const [sort, setSort] = useState<string>('recent')
  
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [editingReview, setEditingReview] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchReviews = async () => {
    setLoading(true)
    try {
      const ratingFilter = filterRating === 'all' ? undefined : parseInt(filterRating)
      const result = await coursesService.getCourseReviews(courseId, orgId, {
        page,
        limit: 10,
        rating: ratingFilter,
        sort,
      })
      setReviews(result.data)
      setTotalPages(result.meta.totalPages)
    } catch (error: any) {
      toast({ title: 'Error loading reviews', description: error.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const fetchStatistics = async () => {
    try {
      const stats = await coursesService.getReviewStatistics(courseId, orgId)
      setStatistics(stats)
    } catch (error: any) {
      console.error('Failed to load statistics:', error)
    }
  }

  useEffect(() => {
    fetchReviews()
  }, [page, filterRating, sort])

  useEffect(() => {
    fetchStatistics()
  }, [])

  const handleSubmitReview = async () => {
    if (rating === 0) {
      toast({ title: 'Please select a rating', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      if (editingReview) {
        await coursesService.updateReview(courseId, orgId, { rating, comment: comment || undefined })
        toast({ title: 'Review updated successfully' })
      } else {
        await coursesService.createReview(courseId, orgId, { rating, comment: comment || undefined })
        toast({ title: 'Review submitted successfully' })
      }
      setReviewDialogOpen(false)
      resetForm()
      fetchReviews()
      fetchStatistics()
    } catch (error: any) {
      toast({ title: 'Failed to submit review', description: error.message, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteReview = async () => {
    if (!confirm('Are you sure you want to delete your review?')) return
    setDeleting(true)
    try {
      await coursesService.deleteReview(courseId, orgId)
      toast({ title: 'Review deleted successfully' })
      fetchReviews()
      fetchStatistics()
    } catch (error: any) {
      toast({ title: 'Failed to delete review', description: error.message, variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  const resetForm = () => {
    setRating(0)
    setComment('')
    setEditingReview(false)
  }

  const openCreateDialog = () => {
    resetForm()
    setReviewDialogOpen(true)
  }

  const openEditDialog = () => {
    const userReview = reviews.find(r => statistics?.userReviewed)
    if (userReview) {
      setRating(userReview.rating)
      setComment(userReview.comment || '')
      setEditingReview(true)
      setReviewDialogOpen(true)
    }
  }

  const ratingDistribution = statistics?.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  const totalReviews = statistics?.totalReviews || 0

  return (
    <div className="space-y-6">
      {/* Statistics Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Average Rating */}
        <Card className="text-center">
          <CardContent className="pt-6">
            <div className="text-4xl font-bold text-gray-900">
              {statistics?.averageRating?.toFixed(1) || '—'}
            </div>
            <div className="mt-2">
              <StarRating rating={statistics?.averageRating || 0} size="lg" />
            </div>
            <p className="text-sm text-gray-500 mt-2">{totalReviews} reviews</p>
          </CardContent>
        </Card>

        {/* Rating Distribution */}
        <Card className="md:col-span-2">
          <CardContent className="pt-6">
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingDistribution[star as keyof typeof ratingDistribution]
                const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0
                return (
                  <div key={star} className="flex items-center gap-3">
                    <div className="flex items-center gap-1 w-12">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{star}</span>
                    </div>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="w-12 text-sm text-gray-500">{count}</div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Review Actions */}
      {isEnrolled && (
        <div className="flex justify-end gap-3">
          {statistics?.userReviewed ? (
            <>
              <Button variant="outline" onClick={openEditDialog} disabled={deleting}>
                <Edit2 className="h-4 w-4 mr-2" />
                Edit Review
              </Button>
              <Button variant="outline" className="text-red-600 hover:text-red-700" onClick={handleDeleteReview} disabled={deleting}>
                {deleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
                Delete Review
              </Button>
            </>
          ) : (
            <Button onClick={openCreateDialog} className="bg-blue-600 hover:bg-blue-700">
              <Star className="h-4 w-4 mr-2" />
              Write a Review
            </Button>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex gap-2">
          <Select value={filterRating} onValueChange={setFilterRating}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="All ratings" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ratings</SelectItem>
              <SelectItem value="5">5 stars</SelectItem>
              <SelectItem value="4">4 stars</SelectItem>
              <SelectItem value="3">3 stars</SelectItem>
              <SelectItem value="2">2 stars</SelectItem>
              <SelectItem value="1">1 star</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most recent</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="highest">Highest rated</SelectItem>
              <SelectItem value="lowest">Lowest rated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-32" />
                    <div className="h-3 bg-gray-200 rounded w-24" />
                    <div className="h-3 bg-gray-200 rounded w-full" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Star className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium">No reviews yet</p>
            <p className="text-sm mt-1">Be the first to review this course</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={review.id}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={review.user.avatar || undefined} />
                    <AvatarFallback>{getInitials(review.user.firstName, review.user.lastName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {review.user.firstName} {review.user.lastName}
                        </p>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <p className="text-xs text-gray-400">{formatDate(review.createdAt)}</p>
                    </div>
                    {review.comment && (
                      <p className="text-sm text-gray-600 mt-2">{review.comment}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-500 py-2">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingReview ? 'Edit Your Review' : 'Write a Review'}</DialogTitle>
            <DialogDescription>
              Share your experience with this course
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Rating</Label>
              <StarRating rating={rating} onRatingChange={setRating} size="lg" />
            </div>
            <div className="space-y-2">
              <Label>Comment (Optional)</Label>
              <Textarea
                placeholder="What did you like about this course?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitReview} disabled={submitting} className="bg-blue-600 hover:bg-blue-700">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {editingReview ? 'Update Review' : 'Submit Review'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}