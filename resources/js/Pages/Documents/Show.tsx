import React, { useMemo, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
  ArrowLeft,
  Download,
  FileText,
  FolderOpen,
  History,
  MessageSquare,
  Plus,
  Share2,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { resolveDocumentLayout } from './resolveDocumentLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { EmptyState } from '@/Components/ui/empty-state';
import { safeRoute } from '@/utils/route';
import { assetUrl } from '@/utils/assetUrl';
import type { PageProps as InertiaPageProps } from '@/types';

interface DocumentData {
  id: number;
  title: string;
  description: string | null;
  original_filename: string;
  file_path: string;
  file_type: string;
  module: string;
  category?: { name: string };
  uploader?: { name: string };
  created_at: string;
  file_size: number;
  access_level: string;
  download_count: number;
  tags: string | null;
  comments?: Array<{ id: number; user?: { name: string }; created_at: string; comment: string }>;
  versions?: Array<{ id: number; version_number: number; created_at: string; change_log: string | null }>;
  shares?: Array<{ id: number; user?: { name: string }; permission: string }>;
}

interface ShareableUser {
  id: number;
  name: string;
  email: string;
}

interface DocumentShowProps extends InertiaPageProps {
  document: DocumentData;
  isOwner: boolean;
  permission: string;
  shareableUsers: ShareableUser[];
}

export default function DocumentShow({ document, isOwner, permission, shareableUsers }: DocumentShowProps) {
  const page = usePage<DocumentShowProps>();
  const roles: string[] = (page?.props?.auth?.user?.roles ?? []).map(String);

  const [showCommentForm, setShowCommentForm] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [showShareForm, setShowShareForm] = useState(false);

  const {
    data: commentData,
    setData: setCommentData,
    post: postComment,
    processing: postingComment,
    errors: commentErrors,
    reset: resetComment,
  } = useForm({ comment: '' });

  const {
    data: shareData,
    setData: setShareData,
    post: postShare,
    processing: sharingDocument,
    errors: shareErrors,
    reset: resetShare,
  } = useForm({ user_id: '', permission: 'view' });

  const { delete: destroy } = useForm();

  const handleAddComment = () => {
    postComment(safeRoute('documents.comments.add', document.id), {
      preserveScroll: true,
      onSuccess: () => {
        resetComment();
        setShowCommentForm(false);
      },
    });
  };

  const handleShareDocument = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    postShare(safeRoute('documents.share', document.id), {
      preserveScroll: true,
      onSuccess: () => {
        resetShare();
        setShowShareForm(false);
      },
    });
  };

  const handleDownload = () => {
    window.location.href = safeRoute('documents.download', document.id);
  };

  const getAccessLabel = () => {
    const labels: Record<string, string> = {
      private: 'Private',
      department: 'Department',
      module: 'Module',
      public: 'Public',
    };
    return labels[document.access_level] || 'Private';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const Layout = useMemo(() => resolveDocumentLayout(roles, document.module), [roles, document.module]);

  return (
    <Layout title={document.title}>
      <Head title={document.title} />
      <PageContainer>
        <PageHeader
          title={document.title}
          description={document.description || document.original_filename}
          actions={
            <>
              <Button asChild variant="outline">
                <Link href={safeRoute('documents.index')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Documents
                </Link>
              </Button>
              <Button type="button" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              {isOwner && (
                <>
                  <Button asChild variant="outline">
                    <Link href={safeRoute('documents.index', { modal: 'edit', document: document.id })}>Edit</Link>
                  </Button>
                  <Button asChild variant="destructive">
                    <Link href={safeRoute('documents.index', { modal: 'delete', document: document.id })}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Link>
                  </Button>
                </>
              )}
            </>
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{document.module.replace(/_/g, ' ')}</Badge>
          <Badge variant="outline">{document.category?.name || 'Uncategorized'}</Badge>
          <Badge variant="outline">{getAccessLabel()} access</Badge>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Uploaded by {document.uploader?.name || 'Unknown'} · {formatDate(document.created_at)} ·{' '}
            {formatFileSize(document.file_size)}
          </span>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-coin-500" />
                  Document preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-gray-50 dark:bg-gray-950">
                  {document.file_type === 'image' && (
                    <img
                      src={assetUrl(`storage/${document.file_path}`)}
                      alt={document.title}
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                  {document.file_type === 'video' && (
                    <video src={assetUrl(`storage/${document.file_path}`)} controls className="max-h-full max-w-full" />
                  )}
                  {!['image', 'video'].includes(document.file_type) && (
                    <EmptyState
                      title="Preview unavailable"
                      description="Download the original file to view its contents."
                      icon={<FileText className="h-8 w-8" />}
                      action={
                        <Button type="button" onClick={handleDownload}>
                          <Download className="mr-2 h-4 w-4" />
                          Download file
                        </Button>
                      }
                    />
                  )}
                </div>
                {(document.file_type === 'image' || document.file_type === 'video') && (
                  <div className="mt-4 flex justify-end">
                    <Button type="button" variant="outline" onClick={handleDownload}>
                      <Download className="mr-2 h-4 w-4" />
                      Download original
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-coin-500" />
                    Comments <Badge variant="outline">{document.comments?.length || 0}</Badge>
                  </CardTitle>
                  {permission === 'view' && (
                    <Button type="button" size="sm" onClick={() => setShowCommentForm(!showCommentForm)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add comment
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {showCommentForm && (
                  <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                    <label htmlFor="document-comment" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                      Your comment
                    </label>
                    <textarea
                      id="document-comment"
                      value={commentData.comment}
                      onChange={(e) => setCommentData('comment', e.target.value)}
                      placeholder="Add a comment..."
                      rows={3}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                    />
                    {commentErrors.comment && <p className="text-sm text-red-600">{String(commentErrors.comment)}</p>}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" onClick={handleAddComment} disabled={postingComment}>
                        {postingComment ? 'Posting...' : 'Post comment'}
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setShowCommentForm(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {document.comments && document.comments.length > 0 ? (
                  document.comments.map((comment) => (
                    <div key={comment.id} className="rounded-lg border border-gray-100 p-4 dark:border-gray-800">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-gray-900 dark:text-gray-100">
                          {comment.user?.name || 'Unknown user'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(comment.created_at)}</p>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{comment.comment}</p>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    size="sm"
                    title="No comments yet"
                    description="Comments about this document will appear here."
                    icon={<MessageSquare className="h-6 w-6" />}
                  />
                )}
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5 text-coin-500" />
                  File details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Original filename</p>
                  <p className="mt-1 break-all font-medium text-gray-900 dark:text-gray-100">
                    {document.original_filename}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Category</p>
                  <p className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                    {document.category?.name || 'Uncategorized'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Module</p>
                  <p className="mt-1 capitalize font-medium text-gray-900 dark:text-gray-100">
                    {document.module.replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Access level</p>
                  <p className="mt-1 font-medium text-gray-900 dark:text-gray-100">{getAccessLabel()}</p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Downloads</p>
                  <p className="mt-1 font-medium text-gray-900 dark:text-gray-100">{document.download_count || 0}</p>
                </div>
                {document.tags && (
                  <div>
                    <p className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                      <Tag className="h-4 w-4" />
                      Tags
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {document.tags.split(',').map((tag, idx) => (
                        <Badge key={`${tag}-${idx}`} variant="outline">
                          {tag.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {permission === 'edit' && (
              <Card>
                <CardHeader>
                  <CardTitle>Document actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    type="button"
                    variant={showShareForm ? 'secondary' : 'outline'}
                    className="w-full justify-start"
                    onClick={() => setShowShareForm(!showShareForm)}
                  >
                    <Share2 className="mr-2 h-4 w-4" />
                    Share document
                  </Button>
                  <Button
                    type="button"
                    variant={showVersions ? 'secondary' : 'outline'}
                    className="w-full justify-start"
                    onClick={() => setShowVersions(!showVersions)}
                  >
                    <History className="mr-2 h-4 w-4" />
                    Version history
                  </Button>

                  {showShareForm && (
                    <form onSubmit={handleShareDocument} className="space-y-3 rounded-lg bg-gray-50 p-4 dark:bg-gray-950">
                      <div>
                        <label htmlFor="share-user" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                          Share with
                        </label>
                        <select
                          id="share-user"
                          value={shareData.user_id}
                          onChange={(e) => setShareData('user_id', e.target.value)}
                          className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          required
                        >
                          <option value="">Select a user</option>
                          {shareableUsers.map((user) => (
                            <option key={user.id} value={String(user.id)}>
                              {user.name} ({user.email})
                            </option>
                          ))}
                        </select>
                        {shareErrors.user_id && <p className="mt-1 text-sm text-red-600">{String(shareErrors.user_id)}</p>}
                      </div>
                      <div>
                        <label
                          htmlFor="share-permission"
                          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200"
                        >
                          Permission
                        </label>
                        <select
                          id="share-permission"
                          value={shareData.permission}
                          onChange={(e) => setShareData('permission', e.target.value)}
                          className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                        >
                          <option value="view">View</option>
                          <option value="edit">Edit</option>
                        </select>
                        {shareErrors.permission && (
                          <p className="mt-1 text-sm text-red-600">{String(shareErrors.permission)}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button type="submit" disabled={sharingDocument} className="flex-1">
                          {sharingDocument ? 'Sharing...' : 'Share'}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowShareForm(false)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}

                  {showVersions && (
                    <div className="space-y-2 rounded-lg bg-gray-50 p-4 dark:bg-gray-950">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Versions</p>
                      {document.versions && document.versions.length > 0 ? (
                        document.versions.map((version) => (
                          <div
                            key={version.id}
                            className="rounded-lg border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900"
                          >
                            <p className="font-semibold text-gray-900 dark:text-gray-100">Version {version.version_number}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(version.created_at)}</p>
                            {version.change_log && (
                              <p className="mt-1 text-gray-600 dark:text-gray-300">{version.change_log}</p>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">No previous versions.</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {document.shares && document.shares.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Shared with</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {document.shares.map((share) => (
                    <div
                      key={share.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 dark:border-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {share.user?.name || 'Unknown user'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {share.permission === 'view' ? 'Can view' : 'Can edit'}
                        </p>
                      </div>
                      {permission === 'edit' && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Revoke access for ${share.user?.name || 'user'}`}
                          onClick={() => {
                            destroy(
                              safeRoute('documents.shares.revoke', { document: document.id, share: share.id }),
                              {
                                onSuccess: () => window.location.reload(),
                              },
                            );
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </aside>
        </div>
      </PageContainer>
    </Layout>
  );
}
