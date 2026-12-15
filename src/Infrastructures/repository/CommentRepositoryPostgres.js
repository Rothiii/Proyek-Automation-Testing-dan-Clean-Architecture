import CommentRepository from '../../Domains/comments/CommentRepository.js';
import NotFoundError from '../../Commons/exceptions/NotFoundError.js';
import AuthorizationError from '../../Commons/exceptions/AuthorizationError.js';

class CommentRepositoryPostgres extends CommentRepository {
  constructor(pool, idGenerator) {
    super();
    this._pool = pool;
    this._idGenerator = idGenerator;
  }

  async addComment({ content, owner, threadId }) {
    const id = `comment-${this._idGenerator()}`;
    const date = new Date().toISOString();

    const query = {
      text: 'INSERT INTO comments (id, content, owner, thread_id, date) VALUES($1, $2, $3, $4, $5) RETURNING id, content, owner',
      values: [id, content, owner, threadId, date],
    };

    const { rows } = await this._pool.query(query);
    return rows[0];
  }

  async verifyCommentExists(commentId) {
    const query = {
      text: 'SELECT id FROM comments WHERE id = $1 AND is_delete = false',
      values: [commentId],
    };

    const { rowCount } = await this._pool.query(query);

    if (!rowCount) {
      throw new NotFoundError('komentar tidak ditemukan');
    }
  }

  async verifyCommentOwner(commentId, owner) {
    const query = {
      text: 'SELECT id, owner FROM comments WHERE id = $1 AND is_delete = false',
      values: [commentId],
    };

    const { rowCount, rows } = await this._pool.query(query);

    if (!rowCount) {
      throw new NotFoundError('komentar tidak ditemukan');
    }

    if (rows[0].owner !== owner) {
      throw new AuthorizationError('anda tidak berhak mengakses resource ini');
    }
  }

  async deleteComment(commentId) {
    const query = {
      text: 'UPDATE comments SET is_delete = true WHERE id = $1',
      values: [commentId],
    };

    await this._pool.query(query);
  }

  async getCommentsByThreadId(threadId) {
    const query = {
      text: `
        SELECT comments.id, comments.content, comments.date, comments.is_delete, users.username,
          COUNT(comment_likes.owner)::int AS like_count
        FROM comments
        LEFT JOIN users ON users.id = comments.owner
        LEFT JOIN comment_likes ON comment_likes.comment_id = comments.id
        WHERE comments.thread_id = $1
        GROUP BY comments.id, comments.content, comments.date, comments.is_delete, users.username
        ORDER BY comments.date ASC, comments.id ASC
      `,
      values: [threadId],
    };

    const { rows } = await this._pool.query(query);
    return rows;
  }

  async toggleCommentLike(commentId, owner) {
    // satu baris per pasangan komentar + pengguna, jadi like mengulang membatalkan like
    const deleteQuery = {
      text: 'DELETE FROM comment_likes WHERE comment_id = $1 AND owner = $2',
      values: [commentId, owner],
    };

    const { rowCount } = await this._pool.query(deleteQuery);

    if (rowCount) {
      return;
    }

    const insertQuery = {
      text: 'INSERT INTO comment_likes (comment_id, owner, date) VALUES($1, $2, $3)',
      values: [commentId, owner, new Date().toISOString()],
    };

    await this._pool.query(insertQuery);
  }
}

export default CommentRepositoryPostgres;
