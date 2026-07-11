import { Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { EnrichmentService } from '../services/EnrichmentService';
import { asyncHandler } from '../utils/asyncHandler';
import { logger } from '../config/logger';

export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly enrichmentService: EnrichmentService
  ) {}

  /**
   * @openapi
   * /api/users:
   *   get:
   *     tags: [Users]
   *     summary: Get all users
   *     description: Retrieve a paginated list of all user profiles.
   *     parameters:
   *       - $ref: '#/components/parameters/PageParam'
   *       - $ref: '#/components/parameters/LimitParam'
   *     responses:
   *       200:
   *         description: Paginated list of users
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/PaginatedUsers'
   *       400:
   *         description: Invalid query parameters
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       429:
   *         description: Too many requests
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  getAll = asyncHandler(async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 10, 100);

    const result = await this.userService.getAllUsers({ page, limit });

    logger.info({ page, limit, total: result.pagination.total }, 'GET /users response sent');

    res.status(200).json(result);
  });

  /**
   * @openapi
   * /api/users/{id}:
   *   get:
   *     tags: [Users]
   *     summary: Get user by ID
   *     description: Retrieve a single user profile by their UUID.
   *     parameters:
   *       - $ref: '#/components/parameters/UserIdParam'
   *     responses:
   *       200:
   *         description: User profile
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/User'
   *       400:
   *         description: Invalid UUID
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  getById = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const user = await this.userService.getUserById(id);
    res.status(200).json(user);
  });

  /**
   * @openapi
   * /api/users:
   *   post:
   *     tags: [Users]
   *     summary: Create a new user
   *     description: Create a new user profile with name and email.
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateUserRequest'
   *     responses:
   *       201:
   *         description: User created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/User'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       409:
   *         description: Email already in use
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  create = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.userService.createUser(req.body);
    res.status(201).json(user);
  });

  /**
   * @openapi
   * /api/users/{id}:
   *   put:
   *     tags: [Users]
   *     summary: Update a user
   *     description: Update an existing user's name and/or email.
   *     parameters:
   *       - $ref: '#/components/parameters/UserIdParam'
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/UpdateUserRequest'
   *     responses:
   *       200:
   *         description: User updated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/User'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       409:
   *         description: Email already in use
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  update = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const user = await this.userService.updateUser(id, req.body);
    res.status(200).json(user);
  });

  /**
   * @openapi
   * /api/users/{id}:
   *   delete:
   *     tags: [Users]
   *     summary: Delete a user
   *     description: Permanently delete a user profile.
   *     parameters:
   *       - $ref: '#/components/parameters/UserIdParam'
   *     responses:
   *       204:
   *         description: User deleted successfully
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  delete = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    await this.userService.deleteUser(id);
    res.status(204).send();
  });

  /**
   * @openapi
   * /api/users/{id}/enriched:
   *   get:
   *     tags: [Users]
   *     summary: Get enriched user profile
   *     description: |
   *       Retrieve a user profile enriched with data from an external service.
   *       Uses Circuit Breaker + Retry for resilience. If the external service is
   *       unavailable, returns basic profile with enrichedDataStatus="unavailable".
   *     parameters:
   *       - $ref: '#/components/parameters/UserIdParam'
   *     responses:
   *       200:
   *         description: Enriched user profile (always returns, even with fallback)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/EnrichedUser'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  getEnriched = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const enriched = await this.enrichmentService.getEnrichedUser(id);
    res.status(200).json(enriched);
  });
}
