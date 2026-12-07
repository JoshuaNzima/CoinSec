import React, { useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
  Edit,
  FileArchive,
  FileImage,
  FileText,
  Film,
  Filter,
  FolderOpen,
  Paperclip,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import DocumentUploadModal from '@/Components/DocumentUploadModal';
import Modal from '@/Components/Modal';
import { resolveDocumentLayout } from './resolveDocumentLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { safeRoute } from '@/utils/route';
import { assetUrl } from '@/utils/assetUrl';
import type { PageProps as InertiaPageProps } from '@/types';

interface DocumentCategory {
  id: number;
  name: string;
}

interface Document {
  id: number;
  title: string;
  description: string | null;
  file_path: string;
  file_type: string;
  category?: DocumentCategory;
  access_level: string;
  file_size: number;
  download_count: number;
  module: string;
  tags: string | null;
  expires_at: string | null;
  pinned: boolean;
  original_filename: string;
}

interface DocumentsIndexProps extends InertiaPageProps {
  documents: {
    data: Document[];
    total: number;
    last_page: number;
    links: Array<{ url?: string; label: string; active: boolean }>;
  };
  categories: DocumentCategory[];
  modules: Record<string, string>;
  fileTypes: Record<string, string>;
  modalDocument?: Document | null;
}

function getCurrentSearchParams() {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

function buildIndexUrl(nextParams: Record<string, string | number | undefined | null> = {}) {
  if (typeof window === 'undefined') return safeRoute('documents.index');

  const params = getCurrentSearchParams();

  Object.entries(nextParams).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      params.delete(key);
      return;
    }

    params.set(key, String(value));
  });

  const query = params.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

export default function DocumentsIndex({
  documents,
  categories,
  modules,
  fileTypes,
  modalDocument,
}: DocumentsIndexProps) {
  const page = usePage<DocumentsIndexProps>();
  const roles: string[] = (page?.props?.auth?.user?.roles ?? []).map(String);
  const searchParams = getCurrentSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedFileType, setSelectedFileType] = useState(searchParams.get('file_type') || '');
  const [selectedModule, setSelectedModule] = useState(searchParams.get('module') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest');

  const selectedDocumentId = searchParams.get('document');
  const modalMode = searchParams.get('modal');
  const initialCreateModule = searchParams.get('module') || 'finance';

  const activeDocument = modalDocument ?? documents.data.find((doc) => String(doc.id) === selectedDocumentId) ?? null;

  const editDefaults = activeDocument
    ? {
        title: activeDocument.title,
        description: activeDocument.description ?? '',
        category_id: activeDocument.category ? String(activeDocument.category.id) : '',
        module: activeDocument.module,
        access_level: activeDocument.access_level,
        tags: activeDocument.tags ?? '',
        expires_at: activeDocument.expires_at ?? '',
        pinned: activeDocument.pinned ?? false,
      }
    : undefined;

  const showCreateModal = modalMode === 'create';
  const showEditModal = modalMode === 'edit' && Boolean(activeDocument);
  const showDeleteModal = modalMode === 'delete' && Boolean(activeDocument);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    if (search) params.append('search', search);
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedFileType) params.append('file_type', selectedFileType);
    if (selectedModule) params.append('module', selectedModule);
    if (sortBy) params.append('sort', sortBy);

    const indexUrl = safeRoute('documents.index');
    window.location.href = params.size > 0 ? `${indexUrl}?${params.toString()}` : indexUrl;
  };

  const openCreateModal = () => {
    router.visit(buildIndexUrl({ modal: 'create', document: null, module: initialCreateModule }), {
      preserveScroll: true,
      preserveState: true,
      replace: true,
    });
  };

  const openEditModal = (document: Document) => {
    router.visit(buildIndexUrl({ modal: 'edit', document: document.id }), {
      preserveScroll: true,
      preserveState: true,
      replace: true,
    });
  };

  const openDeleteModal = (document: Document) => {
    router.visit(buildIndexUrl({ modal: 'delete', document: document.id }), {
      preserveScroll: true,
      preserveState: true,
      replace: true,
    });
  };

  const closeModal = () => {
    router.visit(buildIndexUrl({ modal: null, document: null }), {
      preserveScroll: true,
      preserveState: true,
      replace: true,
    });
  };

  const { delete: destroyDocument, processing: deletingDocument } = useForm();

  const getFileIcon = (fileType: string) => {
    const iconClassName = 'h-8 w-8 text-coin-700 dark:text-coin-300';
    const icons: Record<string, React.ReactNode> = {
      image: <FileImage className={iconClassName} />,
      video: <Film className={iconClassName} />,
      document: <FileText className={iconClassName} />,
      archive: <FileArchive className={iconClassName} />,
    };

    return icons[fileType] || <Paperclip className={iconClassName} />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  };

  const getAccessBadge = (accessLevel: string) => {
    const colors: Record<string, string> = {
      private: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      department: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      module: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      public: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    };

    const labels: Record<string, string> = {
      private: 'Private',
      department: 'Department',
      module: 'Module',
      public: 'Public',
    };

    return (
      <span className={`rounded px-2 py-1 text-xs font-semibold ${colors[accessLevel] || colors.private}`}>
        {labels[accessLevel] || 'Private'}
      </span>
    );
  };

  const Layout = useMemo(() => {
    const moduleKey = selectedModule || activeDocument?.module || (showCreateModal ? initialCreateModule : undefined);
    return resolveDocumentLayout(roles, moduleKey);
  }, [roles, selectedModule, activeDocument?.module, showCreateModal, initialCreateModule]);

  const handleDeleteDocument = () => {
    if (!activeDocument) return;

    destroyDocument(safeRoute('documents.destroy', activeDocument.id), {
      onSuccess: () => closeModal(),
      preserveScroll: true,
    });
  };

  return (
    <Layout title="Documents">
      <Head title="Documents" />
      <PageContainer>
        <PageHeader
          title="Documents"
          description="Browse and manage shared files across your modules."
          actions={
            <Button type="button" onClick={openCreateModal}>
              <Upload className="mr-2 h-4 w-4" />
              Upload document
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-coin-100 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
                <FolderOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Matching documents</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{documents.total}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Categories</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{categories.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <FolderOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Available modules</p>
                <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{Object.keys(modules).length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-coin-500" />
              Find a document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Search</span>
                <span className="relative block">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    type="search"
                    placeholder="Title, description or tag"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </span>
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Category</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">File type</span>
                <select
                  value={selectedFileType}
                  onChange={(e) => setSelectedFileType(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="">All types</option>
                  {Object.entries(fileTypes).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Module</span>
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="">All modules</option>
                  {Object.entries(modules).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-1.5 sm:col-span-2 xl:col-span-1">
                <label htmlFor="documents-sort" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Sort by
                </label>
                <select
                  id="documents-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="most_downloaded">Most downloaded</option>
                  <option value="name">Name</option>
                </select>
              </div>

              <div className="flex gap-2 sm:col-span-2 xl:col-span-6">
                <Button type="submit">
                  <Filter className="mr-2 h-4 w-4" />
                  Apply filters
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                    setSelectedFileType('');
                    setSelectedModule('');
                    setSortBy('newest');
                    window.location.href = safeRoute('documents.index');
                  }}
                >
                  Clear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {documents.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {documents.data.map((doc) => (
              <Card key={doc.id} className="overflow-hidden transition-shadow hover:shadow-card-hover">
                <Link href={safeRoute('documents.show', doc.id)} className="group block">
                  <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-gray-50 dark:bg-gray-950">
                    {doc.file_type === 'image' ? (
                      <img
                        src={assetUrl(`storage/${doc.file_path}`)}
                        alt={doc.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : doc.file_type === 'video' ? (
                      <video src={assetUrl(`storage/${doc.file_path}`)} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-gray-900">
                        {getFileIcon(doc.file_type)}
                      </span>
                    )}
                    {doc.pinned && (
                      <Badge variant="warning" className="absolute right-3 top-3">
                        Pinned
                      </Badge>
                    )}
                  </div>
                </Link>

                <CardContent className="space-y-3 p-4">
                  <div className="min-w-0">
                    <Link
                      href={safeRoute('documents.show', doc.id)}
                      className="line-clamp-1 font-semibold text-gray-900 hover:text-coin-700 dark:text-gray-100 dark:hover:text-coin-300"
                    >
                      {doc.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-gray-600 dark:text-gray-300">
                      {doc.description || doc.original_filename}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {getAccessBadge(doc.access_level)}
                    {doc.category?.name && <Badge variant="outline">{doc.category.name}</Badge>}
                    <Badge variant="secondary">{modules[doc.module] || doc.module.replace(/_/g, ' ')}</Badge>
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <span>{formatFileSize(doc.file_size)}</span>
                    <span>{doc.download_count || 0} downloads</span>
                  </div>
                </CardContent>

                <CardFooter className="flex gap-2 p-4 pt-0">
                  <Button asChild size="sm" className="flex-1">
                    <Link href={safeRoute('documents.show', doc.id)}>View document</Link>
                  </Button>
                  <Button type="button" size="icon" variant="outline" aria-label={`Edit ${doc.title}`} onClick={() => openEditModal(doc)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={`Delete ${doc.title}`}
                    className="text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                    onClick={() => openDeleteModal(doc)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            variant="card"
            title="No documents found"
            description="Try another search or adjust the filters. You can also add a document to this library."
            icon={<FolderOpen className="h-8 w-8" />}
            action={
              <Button type="button" onClick={openCreateModal}>
                <Upload className="mr-2 h-4 w-4" />
                Upload document
              </Button>
            }
          />
        )}

        {documents.last_page > 1 && (
          <nav aria-label="Document pages" className="flex flex-wrap justify-center gap-2">
            {documents.links?.map((link, idx) => (
              <Link
                key={idx}
                href={link.url || '#'}
                aria-current={link.active ? 'page' : undefined}
                aria-disabled={!link.url}
                className={`inline-flex min-h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium ${
                  link.active
                    ? 'border-coin-700 bg-coin-700 text-white dark:border-coin-600 dark:bg-coin-600'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
                } ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                dangerouslySetInnerHTML={{ __html: link.label }}
              />
            ))}
          </nav>
        )}

        <DocumentUploadModal
          open={showCreateModal || showEditModal}
          mode={showEditModal ? 'edit' : 'create'}
          onClose={closeModal}
          categories={categories}
          modules={modules}
          submitUrl={
            showEditModal && activeDocument
              ? safeRoute('documents.update', activeDocument.id)
              : safeRoute('documents.store')
          }
          initialModule={showEditModal && activeDocument ? activeDocument.module : initialCreateModule}
          initialAccessLevel={showEditModal && activeDocument ? activeDocument.access_level : 'department'}
          initialCategoryId={showEditModal && activeDocument?.category ? String(activeDocument.category.id) : ''}
          initialValues={editDefaults}
          onSuccess={() => {
            if (showEditModal) {
              router.visit(buildIndexUrl({ modal: null, document: null }), {
                preserveScroll: true,
                preserveState: true,
                replace: true,
              });
            }
          }}
          onModuleChange={(moduleKey) => {
            setSelectedModule(moduleKey);
          }}
        />

        {showDeleteModal && activeDocument && (
          <Modal show={true} onClose={closeModal} maxWidth="md">
            <div className="bg-white p-6 dark:bg-gray-900">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-red-100 p-3 text-red-600 dark:bg-red-900/30 dark:text-red-300">
                  <Trash2 size={22} />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Delete document?</h2>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    This will permanently remove <span className="font-semibold">{activeDocument.title}</span> and its
                    file. This cannot be undone.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 border-t border-gray-200 pt-6 sm:flex-row dark:border-gray-700">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeModal}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleDeleteDocument}
                  disabled={deletingDocument}
                  variant="destructive"
                  className="flex-1"
                >
                  <Trash2 size={18} />
                  {deletingDocument ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </PageContainer>
    </Layout>
  );
}
