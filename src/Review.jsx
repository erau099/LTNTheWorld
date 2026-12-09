import { useEffect, useState } from 'react'
import DashboardHeader from './components/DashboardHeader'

function Review() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/reviews/my-reviews', {
      credentials: 'include',
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => setReviews(data))
      .catch(err => {
        console.error('Failed to load reviews:', err)
        setError('Could not load your reviews.')
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="cdashboard">
      <DashboardHeader />

      <main style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px 48px', boxSizing: 'border-box' }}>
        <h1>My Reviews</h1>

        {loading && <p>Loading reviews...</p>}

        {error && <p>{error}</p>}

        {!loading && !error && reviews.length === 0 && (
          <p>You haven't submitted any reviews yet.</p>
        )}

        {reviews.map(review => (
          <div
            key={review.id}
            style={{
              background: '#fff',
              border: '1px solid #ddd',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '12px',
            }}
          >
            <h3>{review.food?.foodItem ?? 'Food review'}</h3>

            <p>
              <strong>Rating:</strong> {review.rating}/5
            </p>

            <p>{review.comment || 'No comment provided.'}</p>

            <small>
              {review.createdAt
                ? new Date(review.createdAt).toLocaleDateString()
                : ''}
            </small>
          </div>
        ))}
      </main>
    </div>
  )
}

export default Review