import ToggleCommentLikeUseCase from '../ToggleCommentLikeUseCase.js';
import NotFoundError from '../../../Commons/exceptions/NotFoundError.js';

describe('ToggleCommentLikeUseCase', () => {
  it('should orchestrating toggle comment like action correctly', async () => {
    // Arrange
    const payload = {
      threadId: 'thread-123',
      commentId: 'comment-123',
      owner: 'user-123',
    };

    const mockThreadRepository = {
      verifyThreadExists: vi.fn().mockResolvedValue(),
    };

    const mockCommentRepository = {
      verifyCommentExists: vi.fn().mockResolvedValue(),
      toggleCommentLike: vi.fn().mockResolvedValue(),
    };

    const toggleCommentLikeUseCase = new ToggleCommentLikeUseCase({
      threadRepository: mockThreadRepository,
      commentRepository: mockCommentRepository,
    });

    // Action
    await toggleCommentLikeUseCase.execute(payload);

    // Assert
    expect(mockThreadRepository.verifyThreadExists)
      .toHaveBeenCalledWith(payload.threadId);
    expect(mockCommentRepository.verifyCommentExists)
      .toHaveBeenCalledWith(payload.commentId);
    expect(mockCommentRepository.toggleCommentLike)
      .toHaveBeenCalledWith(payload.commentId, payload.owner);
  });

  it('should throw NotFoundError when thread not found', async () => {
    // Arrange
    const payload = {
      threadId: 'thread-xxx',
      commentId: 'comment-123',
      owner: 'user-123',
    };

    const mockThreadRepository = {
      verifyThreadExists: vi.fn().mockRejectedValue(new NotFoundError('thread tidak ditemukan')),
    };

    const mockCommentRepository = {
      verifyCommentExists: vi.fn().mockResolvedValue(),
      toggleCommentLike: vi.fn().mockResolvedValue(),
    };

    const toggleCommentLikeUseCase = new ToggleCommentLikeUseCase({
      threadRepository: mockThreadRepository,
      commentRepository: mockCommentRepository,
    });

    // Action & Assert
    await expect(toggleCommentLikeUseCase.execute(payload))
      .rejects.toThrowError(NotFoundError);
    expect(mockCommentRepository.verifyCommentExists).not.toHaveBeenCalled();
    expect(mockCommentRepository.toggleCommentLike).not.toHaveBeenCalled();
  });

  it('should throw NotFoundError when comment not found', async () => {
    // Arrange
    const payload = {
      threadId: 'thread-123',
      commentId: 'comment-xxx',
      owner: 'user-123',
    };

    const mockThreadRepository = {
      verifyThreadExists: vi.fn().mockResolvedValue(),
    };

    const mockCommentRepository = {
      verifyCommentExists: vi.fn().mockRejectedValue(new NotFoundError('komentar tidak ditemukan')),
      toggleCommentLike: vi.fn().mockResolvedValue(),
    };

    const toggleCommentLikeUseCase = new ToggleCommentLikeUseCase({
      threadRepository: mockThreadRepository,
      commentRepository: mockCommentRepository,
    });

    // Action & Assert
    await expect(toggleCommentLikeUseCase.execute(payload))
      .rejects.toThrowError(NotFoundError);
    expect(mockCommentRepository.toggleCommentLike).not.toHaveBeenCalled();
  });
});
