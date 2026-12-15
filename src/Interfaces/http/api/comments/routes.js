import express from 'express';

const createCommentsRouter = (handler, authenticationMiddleware) => {
  const router = express.Router({ mergeParams: true });

  router.post('/', authenticationMiddleware, handler.postCommentHandler);
  router.delete('/:commentId', authenticationMiddleware, handler.deleteCommentHandler);
  // menyukai dan batal menyukai memakai route yang sama (toggle)
  router.put('/:commentId/likes', authenticationMiddleware, handler.putCommentLikeHandler);

  return router;
};

export default createCommentsRouter;
