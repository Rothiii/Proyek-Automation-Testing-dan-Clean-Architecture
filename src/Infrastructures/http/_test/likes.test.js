import request from 'supertest';
import pool from '../../database/postgres/pool.js';
import UsersTableTestHelper from '../../../../tests/UsersTableTestHelper.js';
import AuthenticationsTableTestHelper from '../../../../tests/AuthenticationsTableTestHelper.js';
import ThreadsTableTestHelper from '../../../../tests/ThreadsTableTestHelper.js';
import CommentsTableTestHelper from '../../../../tests/CommentsTableTestHelper.js';
import container from '../../container.js';
import createServer from '../createServer.js';
import AuthenticationTokenManager from '../../../Applications/security/AuthenticationTokenManager.js';

describe('HTTP server - likes', () => {
  let app;
  let accessToken;

  beforeAll(async () => {
    app = await createServer(container);
  });

  beforeEach(async () => {
    await UsersTableTestHelper.addUser({ id: 'user-123', username: 'dicoding' });
    await UsersTableTestHelper.addUser({ id: 'user-456', username: 'johndoe' });
    await ThreadsTableTestHelper.addThread({ id: 'thread-123', owner: 'user-123' });
    await CommentsTableTestHelper.addComment({ id: 'comment-123', owner: 'user-123', threadId: 'thread-123' });

    accessToken = await container
      .getInstance(AuthenticationTokenManager.name)
      .createAccessToken({ id: 'user-456', username: 'johndoe' });
  });

  afterEach(async () => {
    // menghapus komentar ikut menghapus baris like lewat foreign key cascade
    await CommentsTableTestHelper.cleanTable();
    await ThreadsTableTestHelper.cleanTable();
    await UsersTableTestHelper.cleanTable();
    await AuthenticationsTableTestHelper.cleanTable();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('PUT /threads/:threadId/comments/:commentId/likes', () => {
    it('should response 401 when authorization header not provided', async () => {
      // Action
      const response = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes');

      // Assert
      expect(response.status).toEqual(401);
      expect(response.body.message).toEqual('Missing authentication');
    });

    it('should response 404 when thread not found', async () => {
      // Action
      const response = await request(app)
        .put('/threads/thread-xxx/comments/comment-123/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(response.status).toEqual(404);
      expect(response.body.status).toEqual('fail');
    });

    it('should response 404 when comment not found', async () => {
      // Action
      const response = await request(app)
        .put('/threads/thread-123/comments/comment-xxx/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(response.status).toEqual(404);
      expect(response.body.status).toEqual('fail');
    });

    it('should like comment and show likeCount 1 on thread detail, then unlike back to 0', async () => {
      // Action - menyukai komentar
      const likeResponse = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(likeResponse.status).toEqual(200);
      expect(likeResponse.body.status).toEqual('success');

      const detailAfterLike = await request(app).get('/threads/thread-123');

      expect(detailAfterLike.status).toEqual(200);
      expect(detailAfterLike.body.data.thread.comments[0].likeCount).toEqual(1);

      // Action - membatalkan suka
      const unlikeResponse = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(unlikeResponse.status).toEqual(200);
      expect(unlikeResponse.body.status).toEqual('success');

      const detailAfterUnlike = await request(app).get('/threads/thread-123');

      expect(detailAfterUnlike.body.data.thread.comments[0].likeCount).toEqual(0);
    });
  });
});
