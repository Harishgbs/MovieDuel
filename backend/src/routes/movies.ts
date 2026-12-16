import { Router, Request, Response } from 'express';
import {
  MOVIE_INDUSTRIES,
  searchMovies,
  searchActors,
  getMovieDetails,
} from '../services/movieService';

const router = Router();

router.get('/industries', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json({ industries: MOVIE_INDUSTRIES });
});

router.get('/actors', async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const industry = typeof req.query.industry === 'string' ? req.query.industry : 'all';
    const actors = await searchActors(q, industry);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ actors });
  } catch (error) {
    console.error('Actor search error:', error);
    res.status(500).json({ message: 'Failed to search actors' });
  }
});

router.get('/search', async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const industry = typeof req.query.industry === 'string' ? req.query.industry : 'all';
    const actor = typeof req.query.actor === 'string' ? req.query.actor : '';
    const suggestions = await searchMovies(q, industry, actor);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ suggestions });
  } catch (error) {
    console.error('Movie search error:', error);
    res.status(500).json({ message: 'Failed to search movies' });
  }
});

router.get('/:id/details', async (req: Request, res: Response) => {
  try {
    const details = await getMovieDetails(decodeURIComponent(req.params.id));
    if (!details) {
      res.status(404).json({ message: 'Movie details not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({ movie: details });
  } catch (error) {
    console.error('Movie details error:', error);
    res.status(500).json({ message: 'Failed to fetch movie details' });
  }
});

export default router;
