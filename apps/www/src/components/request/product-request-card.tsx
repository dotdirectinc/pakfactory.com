'use client';

import {useEffect, useId, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {ImagePlus, X} from 'lucide-react';
import {RequestProductCard} from '@pakfactory/brief-builder-ui/request-product-card';
import {Button} from '@pakfactory/ui/components/button';
import {Checkbox} from '@pakfactory/ui/components/checkbox';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@pakfactory/ui/components/dialog';
import {Input} from '@pakfactory/ui/components/input';
import {Label} from '@pakfactory/ui/components/label';
import {Textarea} from '@pakfactory/ui/components/textarea';
import {cn} from '@pakfactory/ui/lib/utils';
import {CUSTOMIZATION_BUILDER_COPY} from '@/components/customization-builder/copy';
import {DestructiveConfirmDialog} from '@/components/common/destructive-confirm-dialog';
import {MAX_REF_IMAGES} from '@/components/product/contents-field';
import {QuantityPicker} from '@/components/product/quantity-picker';
import {PickImagePreviewProvider, PickThumb, PickThumbPlaceholder} from '@/components/request/pick-image-preview';
import {REQUEST_COPY} from '@/lib/copy/request';
import {
    createEmptyBuilderState,
    buildStepsFromCatalog,
    seedFromCustomizations,
    toRequestCustomizations,
    type CustomizationBuilderState,
} from '@/lib/customization-builder';
import {
    lineCustomizationGroupsForCard,
    type LineCustomizationPick,
} from '@/lib/request/line-customization-groups';
import {lineDimensionDisplay} from '@/lib/request/line-dimension-display';
import {
    fileRejectionReason,
    useAttachmentUpload,
} from '@/lib/rfq/use-attachment-upload';
import type {
    RequestLine,
    RequestReferenceImage,
    UpdateLinePatch,
} from '@/lib/request/request.storage';
import {productHref} from '@/lib/www-routes';
import {productMediaLayerClass} from '@/lib/ui/product-media-scale';
import {REQUEST_UPLOADS_ENABLED} from '@/lib/rfq/uploads';

const CustomizationBuilder = dynamic(
    () =>
        import('@/components/customization-builder/customization-builder').then(
            (mod) => mod.CustomizationBuilder,
        ),
    {ssr: false},
);

const LINK_ACTION_CLASS =
    'h-auto p-0 text-xs font-medium text-primary underline underline-offset-4';

type ProductRequestCardProps = {
    line: RequestLine;
    /** Draft id for reference-image uploads (presign scope). */
    draftId: string;
    onRemove: (lineId: string) => void;
    onUpdate: (lineId: string, patch: UpdateLinePatch) => void;
    /** Pool selection checkbox — Your Request only. */
    selectable?: boolean;
    selected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    /** Step intake (owner Nov 3): less padding so the details get more room. */
    compact?: boolean;
    /**
     * When true, card participates in parent accordion collapse.
     * Parent owns open state via `expanded` / `onExpandedChange`.
     */
    collapsible?: boolean;
    expanded?: boolean;
    onExpandedChange?: (open: boolean) => void;
};

type SpecRow = {key: string; label: string; value: string};

function resolveBuilderState(line: RequestLine): CustomizationBuilderState {
    if (line.customizationBuilder) return line.customizationBuilder;
    if (line.customizations.length) {
        return seedFromCustomizations(line.customizations);
    }
    return createEmptyBuilderState();
}

function formatQuantityList(quantities: number[]): string {
    return quantities.map((n) => n.toLocaleString('en-US')).join(', ');
}

/** One customization pick on the product card: image (if any), label, property values (R42). */
function PickRow({pick, reserveImage}: {pick: LineCustomizationPick; reserveImage: boolean}) {
    const swatches = pick.swatches ?? [];
    return (
        <div className="flex items-start gap-2">
            {pick.imageUrl ? (
                <PickThumb src={pick.imageUrl} label={pick.label} />
            ) : reserveImage ? (
                <PickThumbPlaceholder />
            ) : null}
            <div className={cn('flex min-w-0 flex-col gap-1', (pick.imageUrl || reserveImage) && 'pt-1')}>
                <span>{formatPickLabel(pick)}</span>
                {swatches.length > 0 ? (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {swatches.map((sw) => (
                            <li key={sw.label} className="flex items-center gap-1.5">
                                <PickThumb
                                    size="sm"
                                    label={sw.label}
                                    {...(sw.imageUrl ? {src: sw.imageUrl} : {})}
                                    {...(sw.color ? {color: sw.color} : {})}
                                />
                                {sw.label}
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>
        </div>
    );
}

function formatPickLabel(pick: LineCustomizationPick): string {
    const props = (pick.properties ?? []).filter(Boolean);
    if (props.length === 0) return pick.label;
    return `${pick.label} (${props.join(', ')})`;
}

function buildNotesRows(line: RequestLine): SpecRow[] {
    const rows: SpecRow[] = [];
    const contents = line.contents?.trim() ?? '';
    const notes = line.notes?.trim() ?? '';
    const imageCount = line.referenceImages?.length ?? 0;

    if (contents) {
        rows.push({
            key: 'contents',
            label: REQUEST_COPY.contentsSummaryLabel,
            value: contents,
        });
    }
    if (notes) {
        rows.push({
            key: 'notes',
            label: REQUEST_COPY.additionalNotesSummaryLabel,
            value: notes,
        });
    }
    if (imageCount === 1) {
        rows.push({
            key: 'images',
            label: REQUEST_COPY.referenceImageSummaryLabel,
            value: REQUEST_COPY.imagesCountOne,
        });
    } else if (imageCount > 1) {
        rows.push({
            key: 'images',
            label: REQUEST_COPY.referenceImageSummaryLabel,
            value: REQUEST_COPY.imagesCountMany.replace(
                '{n}',
                String(imageCount),
            ),
        });
    }

    return rows;
}

export function ProductRequestCard({
    line,
    draftId,
    onRemove,
    onUpdate,
    selectable = false,
    selected = false,
    onSelectedChange,
    compact = false,
    collapsible = false,
    expanded,
    onExpandedChange,
}: ProductRequestCardProps) {
    const title = line.productTitle ?? line.productSlug;
    const thumb = line.productMedia?.[0];
    const fieldId = useId();
    const available = line.availableCustomizations ?? line.customizations;

    const [detailsOpen, setDetailsOpen] = useState(false);
    const [customizeOpen, setCustomizeOpen] = useState(false);
    const [qtyOpen, setQtyOpen] = useState(false);
    const [removeOpen, setRemoveOpen] = useState(false);
    const [builderDraft, setBuilderDraft] = useState<CustomizationBuilderState>(
        () => resolveBuilderState(line),
    );
    const [draftContents, setDraftContents] = useState(line.contents);
    const [draftNotes, setDraftNotes] = useState(line.notes ?? '');
    const [draftImages, setDraftImages] = useState<RequestReferenceImage[]>(
        line.referenceImages ?? [],
    );
    const [draftQuantities, setDraftQuantities] = useState(line.quantities);
    const [rejected, setRejected] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const upload = useAttachmentUpload(draftId, setDraftImages);

    useEffect(() => {
        if (!detailsOpen) return;
        setDraftContents(line.contents);
        setDraftNotes(line.notes ?? '');
        setDraftImages(line.referenceImages ?? []);
        setRejected([]);
    }, [detailsOpen, line.contents, line.notes, line.referenceImages]);

    useEffect(() => {
        if (!customizeOpen) return;
        setBuilderDraft(resolveBuilderState(line));
    }, [customizeOpen, line]);

    useEffect(() => {
        if (!qtyOpen) return;
        setDraftQuantities(line.quantities);
    }, [qtyOpen, line.quantities]);

    const room = MAX_REF_IMAGES - draftImages.length;
    const qtyList = formatQuantityList(line.quantities);
    const dimensionsValue = lineDimensionDisplay(line);
    // Owner Nov 3: every category shows, with "Specialist to advise" when nothing is picked.
    const customizationGroups = lineCustomizationGroupsForCard(line);
    // R42: once any pick on this card has an image, picks without one get a placeholder tile.
    const cardHasPickImages = customizationGroups.some((g) => g.picks.some((p) => p.imageUrl));
    const notesRows = buildNotesRows(line);
    const dimensionSet = Boolean(dimensionsValue?.trim());
    const showCustomizationDetail =
        dimensionSet || customizationGroups.length > 0;

    function onPickFiles(event: React.ChangeEvent<HTMLInputElement>) {
        const picked = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (!picked.length || room <= 0) return;

        // Same pre-filter as the product rail: the signed S3 policy enforces type
        // and size, but a rejection there is an opaque 403 after the bytes have
        // gone up. Here we can say which file, and why.
        const reasons: string[] = [];
        const accepted = picked.slice(0, room).filter((file) => {
            const reason = fileRejectionReason(file);
            if (reason) reasons.push(reason);
            return !reason;
        });
        setRejected(reasons);
        if (accepted.length) void upload(accepted);
    }

    function removeImage(imageId: string) {
        const doomed = draftImages.find((image) => image.id === imageId);
        if (doomed?.url.startsWith('blob:')) {
            URL.revokeObjectURL(doomed.url);
        }
        // The S3 object under `pending/` is left to the bucket's 30-day lifecycle
        // sweep. It is only promoted to `rfq/` if its key reaches submit, which it
        // now cannot — and minting a delete permit for the browser would be a
        // larger hole than letting the sweep handle it.
        setDraftImages((prev) => prev.filter((image) => image.id !== imageId));
    }

    function saveDetails() {
        onUpdate(line.id, {
            contents: draftContents,
            notes: draftNotes,
            referenceImages: draftImages,
        });
        setDetailsOpen(false);
    }

    function saveQuantities() {
        if (draftQuantities.length === 0) return;
        onUpdate(line.id, {quantities: draftQuantities});
        setQtyOpen(false);
    }

    function handleCustomizeOpenChange(open: boolean) {
        if (!open) {
            onUpdate(line.id, {
                customizationBuilder: builderDraft,
                customizations: toRequestCustomizations(
                    builderDraft,
                    CUSTOMIZATION_BUILDER_COPY.specialistToAdvise,
                    buildStepsFromCatalog(available),
                    line.printableSides ?? [],
                ),
            });
        }
        setCustomizeOpen(open);
    }

    function openForEdit(open: () => void) {
        if (collapsible) onExpandedChange?.(true);
        open();
    }

    function editAction(onEdit: () => void) {
        return (
            <Button
                type="button"
                variant="link"
                className={cn(LINK_ACTION_CLASS, 'shrink-0')}
                onClick={() => openForEdit(onEdit)}
            >
                {REQUEST_COPY.paperEdit}
            </Button>
        );
    }

    return (
        <li>
            <PickImagePreviewProvider>
            <RequestProductCard
                {...(compact ? {className: 'p-6'} : {})}
                {...(collapsible
                    ? {
                          expanded: expanded ?? false,
                          onExpandedChange,
                          collapsedSummary: qtyList
                              ? `${REQUEST_COPY.quantityLabel} ${qtyList}`
                              : REQUEST_COPY.notAdded,
                          expandLabel: (expanded ?? false)
                              ? REQUEST_COPY.collapseLineDetails.replace(
                                    '{title}',
                                    title,
                                )
                              : REQUEST_COPY.expandLineDetails.replace(
                                    '{title}',
                                    title,
                                ),
                      }
                    : {})}
                title={
                    <Link
                        href={productHref(line.productSlug)}
                        className="text-foreground underline-offset-4 hover:underline"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {title}
                    </Link>
                }
                eyebrow={
                    line.productSku?.trim()
                        ? line.productSku.trim().toUpperCase()
                        : undefined
                }
                thumbSrc={thumb?.src ?? null}
                thumbInnerClassName={productMediaLayerClass}
                detailRows={[
                    {
                        key: 'quantity',
                        label: REQUEST_COPY.quantityLabel,
                        action: editAction(() => setQtyOpen(true)),
                        children: qtyList || (
                            <span className="text-muted-foreground">
                                {REQUEST_COPY.notAdded}
                            </span>
                        ),
                    },
                    {
                        key: 'customization',
                        label: REQUEST_COPY.customizationRowLabel,
                        action: editAction(() => setCustomizeOpen(true)),
                        children: showCustomizationDetail ? (
                            // Owner Nov 3: more room between categories (Dimensions, Materials, …).
                            <div className="flex flex-col gap-5">
                                <div>
                                    <p className="font-medium text-foreground">
                                        Dimensions
                                    </p>
                                    <p className="mt-0.5 text-muted-foreground">
                                        {dimensionSet
                                            ? dimensionsValue
                                            : REQUEST_COPY.specialistToAdvise}
                                    </p>
                                </div>
                                {customizationGroups.map((group) => (
                                    <div key={group.categoryTitle}>
                                        <p className="font-medium text-foreground">
                                            {group.categoryTitle}
                                        </p>
                                        {group.picks.length > 0 ? (
                                            // R42 (owner Nov 3): picks with a catalog image show it; hover previews it.
                                            <ul className="mt-1 flex flex-col gap-1.5 text-muted-foreground">
                                                {group.picks.map((pick, index) => (
                                                    <li key={`${group.categoryTitle}-${pick.label}-${index}`}>
                                                        <PickRow
                                                            pick={pick}
                                                            reserveImage={cardHasPickImages}
                                                        />
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="mt-0.5 text-muted-foreground">
                                                {
                                                    REQUEST_COPY.specialistToAdvise
                                                }
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <span className="text-muted-foreground">
                                {REQUEST_COPY.specialistToAdvise}
                            </span>
                        ),
                    },
                    {
                        key: 'notes',
                        label: REQUEST_COPY.notesAndImageRowLabel,
                        action: editAction(() => setDetailsOpen(true)),
                        children:
                            notesRows.length > 0 ? (
                                <ul className="flex flex-col gap-1">
                                    {notesRows.map((row) => (
                                        <li key={row.key}>
                                            <span className="text-muted-foreground">
                                                {row.label}:{' '}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {row.value}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <span className="text-muted-foreground">
                                    {REQUEST_COPY.notAdded}
                                </span>
                            ),
                    },
                ]}
                footer={
                    <Button
                        type="button"
                        variant="link"
                        className={cn(LINK_ACTION_CLASS, 'text-destructive')}
                        onClick={() => setRemoveOpen(true)}
                    >
                        {REQUEST_COPY.removeLine}
                    </Button>
                }
                trailing={
                    selectable ? (
                        <Checkbox
                            id={fieldId}
                            checked={selected}
                            onCheckedChange={(value) =>
                                onSelectedChange?.(value === true)
                            }
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Select ${title}`}
                            className="size-6 [&_svg]:size-4"
                        />
                    ) : undefined
                }
            />

            <DestructiveConfirmDialog
                open={removeOpen}
                onOpenChange={setRemoveOpen}
                title={REQUEST_COPY.removeLineConfirmTitle}
                description={REQUEST_COPY.removeLineConfirmDescription.replace(
                    '{title}',
                    title,
                )}
                cancelLabel={REQUEST_COPY.removeLineConfirmCancel}
                confirmLabel={REQUEST_COPY.removeLineConfirmAction}
                onConfirm={() => {
                    onRemove(line.id);
                    setRemoveOpen(false);
                }}
            />

            <CustomizationBuilder
                open={customizeOpen}
                onOpenChange={handleCustomizeOpenChange}
                availableCustomizations={available}
                value={builderDraft}
                onChange={setBuilderDraft}
                productTitle={title}
                dimensionInput={line.dimensionInput}
                dimensionRange={line.dimensionRange}
                printableSides={line.printableSides}
                customizationRules={line.customizationRules}
                draftId={draftId}
            />

            <Dialog open={qtyOpen} onOpenChange={setQtyOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{REQUEST_COPY.quantityLabel}</DialogTitle>
                    </DialogHeader>
                    <QuantityPicker
                        volumes={draftQuantities}
                        onAdd={(volume) =>
                            setDraftQuantities((prev) =>
                                [...new Set([...prev, volume])].sort(
                                    (a, b) => a - b,
                                ),
                            )
                        }
                        onRemove={(volume) =>
                            setDraftQuantities((prev) =>
                                prev.filter((item) => item !== volume),
                            )
                        }
                        unitLabel={REQUEST_COPY.unitsSuffix}
                    />
                    <DialogFooter>
                        <Button
                            type="button"
                            disabled={draftQuantities.length === 0}
                            onClick={saveQuantities}
                        >
                            {REQUEST_COPY.saveNotes}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {REQUEST_COPY.notesAndImagesAction}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1">
                            <Label
                                htmlFor={`${fieldId}-contents`}
                                className="flex flex-col items-start gap-1 text-sm font-medium"
                            >
                                <span>{REQUEST_COPY.contentsLabel}</span>
                                <span className="text-xs font-normal leading-snug text-muted-foreground">
                                    {REQUEST_COPY.contentsHelp}
                                </span>
                            </Label>
                            <Input
                                id={`${fieldId}-contents`}
                                value={draftContents}
                                onChange={(event) =>
                                    setDraftContents(event.target.value)
                                }
                                placeholder={REQUEST_COPY.contentsPlaceholder}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label
                                htmlFor={`${fieldId}-notes`}
                                className="text-sm font-medium"
                            >
                                {REQUEST_COPY.additionalNotesLabel}
                            </Label>
                            <Textarea
                                id={`${fieldId}-notes`}
                                rows={6}
                                className="min-h-[8.5rem] rounded-sm bg-background"
                                placeholder={
                                    REQUEST_COPY.additionalNotesPlaceholder
                                }
                                value={draftNotes}
                                onChange={(event) =>
                                    setDraftNotes(event.target.value)
                                }
                            />
                        </div>
                        {REQUEST_UPLOADS_ENABLED ? (
                        <div className="flex flex-col gap-2">
                            <Label className="text-sm font-medium">
                                {REQUEST_COPY.addImagesLabel}
                                <span className="ml-1 font-normal text-muted-foreground">
                                    {REQUEST_COPY.optional}
                                </span>
                            </Label>
                            <p className="text-xs leading-snug text-muted-foreground">
                                {REQUEST_COPY.referenceImagesHelp}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                {draftImages.map((image) => (
                                    <div
                                        key={image.id}
                                        className="relative size-11 overflow-hidden rounded-md border border-border bg-muted"
                                    >
                                        {/* Local object URL — the preview only. What
                                            the backend receives is `image.key`. */}
                                        <img
                                            src={image.url}
                                            alt=""
                                            className={`size-full object-cover ${
                                                image.status === 'uploaded'
                                                    ? ''
                                                    : 'opacity-40'
                                            }`}
                                        />
                                        {image.status === 'uploading' ? (
                                            <span
                                                className="absolute inset-0 grid place-items-center text-xs font-medium text-foreground"
                                                role="status"
                                            >
                                                {REQUEST_COPY.imageUploading}
                                            </span>
                                        ) : null}
                                        {image.status === 'error' ? (
                                            <span className="absolute inset-0 grid place-items-center bg-destructive/10 text-xs font-medium text-destructive">
                                                {REQUEST_COPY.imageFailed}
                                            </span>
                                        ) : null}
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label={`Remove ${image.name}`}
                                            className="absolute top-0 right-0 size-5 rounded-none bg-background/80"
                                            onClick={() =>
                                                removeImage(image.id)
                                            }
                                        >
                                            <X className="size-3" />
                                        </Button>
                                    </div>
                                ))}
                                {room > 0 && REQUEST_UPLOADS_ENABLED ? (
                                    <>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,image/png,image/jpeg,image/webp,image/gif,application/pdf"
                                            multiple
                                            className="sr-only"
                                            onChange={onPickFiles}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            aria-label={
                                                REQUEST_COPY.addImagesLabel
                                            }
                                            className="size-11"
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                        >
                                            <ImagePlus className="size-4" />
                                        </Button>
                                    </>
                                ) : null}
                            </div>
                            {rejected.length ? (
                                <ul className="mt-1 flex flex-col gap-0.5">
                                    {rejected.map((reason) => (
                                        <li
                                            key={reason}
                                            className="text-xs text-destructive"
                                        >
                                            {reason}
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                        </div>
                        ) : null}
                    </div>
                    <DialogFooter>
                        <Button type="button" onClick={saveDetails}>
                            {REQUEST_COPY.saveNotes}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            </PickImagePreviewProvider>
        </li>
    );
}
