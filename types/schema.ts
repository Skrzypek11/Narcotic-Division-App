import { z } from "zod";

// --- Evidence Schemas ---

export const VideoSourceTypeSchema = z.enum([
    "BODYCAM", "DASHCAM", "SURVEILLANCE", "CIVILIAN", "UNDERCOVER", "DRONE", "OTHER"
]);

export const CaptureModeSchema = z.enum(["INTERNAL", "EXTERNAL"]);

export const ExternalDetailsSchema = z.object({
    fullName: z.string(),
    affiliation: z.string().optional(),
    badgeId: z.string().optional(),
    contact: z.string().optional(),
});

export const CapturedBySchema = z.object({
    type: CaptureModeSchema,
    officerId: z.string().optional(), // If INTERNAL
    externalDetails: ExternalDetailsSchema.optional(), // If EXTERNAL
});

export const VideoEvidenceSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    sourceType: VideoSourceTypeSchema,
    otherSourceText: z.string().optional(),
    timestamp: z.string(), // ISO date string
    duration: z.string().optional(),
    capturedBy: CapturedBySchema,
    linkedMarkerIds: z.array(z.string()).optional(),
    url: z.string().url(),
});

export const PhotoEvidenceSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    timestamp: z.string(),
    capturedBy: CapturedBySchema,
    linkedMarkerIds: z.array(z.string()).optional(),
    fileUrl: z.string(), // Base64 or URL
    fileName: z.string(),
});

export const EvidenceSchema = z.object({
    photo: z.array(PhotoEvidenceSchema).optional(),
    video: z.array(VideoEvidenceSchema).optional(),
});

// --- Map Data Schemas ---

export const MarkerColorSchema = z.enum([
    'red', 'blue', 'yellow', 'green', 'orange', 'purple', 'black', 'white'
]);

export const MarkerSchema = z.object({
    id: z.string(),
    x: z.number(),
    y: z.number(),
    color: MarkerColorSchema,
    title: z.string().optional(),
});

export const ShapeTypeSchema = z.enum(['polyline', 'circle', 'rect', 'polygon']);

export const CoordinateSchema = z.object({
    x: z.number(),
    y: z.number(),
});

export const ShapeSchema = z.object({
    id: z.string(),
    type: ShapeTypeSchema,
    color: z.string(),
    coords: z.array(CoordinateSchema),
    radius: z.number().optional(), // For circle
    title: z.string().optional(),
});

export const MapDataSchema = z.object({
    markers: z.array(MarkerSchema),
    shapes: z.array(ShapeSchema),
});

// Use this for Prisma updates
export type Evidence = z.infer<typeof EvidenceSchema>;
export type MapData = z.infer<typeof MapDataSchema>;
export type VideoEvidence = z.infer<typeof VideoEvidenceSchema>;
export type PhotoEvidence = z.infer<typeof PhotoEvidenceSchema>;
export type Marker = z.infer<typeof MarkerSchema>;
export type Shape = z.infer<typeof ShapeSchema>;
