import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData } from '../../lib/response.ts';
import * as service from './inventory.service.ts';
import type {
  AdjustStockInput,
  CreateGoodsIssueInput,
  CreateGoodsReceiptInput,
  CreateItemInput,
  CreateReservationInput,
  CreateWarehouseInput,
  IssueStockInput,
  ListItemsQuery,
  ListTransactionsQuery,
  ReceiveStockInput,
  TransferStockInput,
  UpdateItemInput,
  UpdateWarehouseInput,
} from './inventory.validation.ts';

export async function listWarehouses(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as { plantId?: string; isActive?: 'true' | 'false' };
  sendData(res, await service.listWarehouses(req.auth!.user, query));
}

export async function createWarehouse(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createWarehouse(req.validated.body as CreateWarehouseInput, contextFromRequest(req)));
}

export async function updateWarehouse(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateWarehouse(id, req.validated.body as UpdateWarehouseInput, contextFromRequest(req)));
}

export async function listItems(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListItemsQuery;
  const result = await service.listItems(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getItem(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getItem(req.auth!.user, id));
}

export async function createItem(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createItem(req.validated.body as CreateItemInput, contextFromRequest(req)));
}

export async function updateItem(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateItem(id, req.validated.body as UpdateItemInput, contextFromRequest(req)));
}

export async function listStock(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as {
    warehouseId?: string;
    itemId?: string;
    lowStockOnly?: 'true' | 'false';
  };
  sendData(res, await service.listStock(req.auth!.user, query));
}

export async function listTransactions(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListTransactionsQuery;
  const result = await service.listTransactions(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function receiveStock(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.receiveStock(req.validated.body as ReceiveStockInput, contextFromRequest(req)));
}

export async function issueStock(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.issueStock(req.validated.body as IssueStockInput, contextFromRequest(req)));
}

export async function adjustStock(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.adjustStock(req.validated.body as AdjustStockInput, contextFromRequest(req)));
}

export async function transferStock(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.transferStock(req.validated.body as TransferStockInput, contextFromRequest(req)));
}

export async function listReservations(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as {
    warehouseId?: string;
    itemId?: string;
    workOrderId?: string;
    status?: 'ACTIVE' | 'RELEASED' | 'CONSUMED' | 'EXPIRED';
  };
  sendData(res, await service.listReservations(req.auth!.user, query));
}

export async function createReservation(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createReservation(req.validated.body as CreateReservationInput, contextFromRequest(req)),
  );
}

export async function releaseReservation(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.releaseReservation(id, contextFromRequest(req)));
}

export async function listGoodsReceipts(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as {
    page: number;
    limit: number;
    warehouseId?: string;
    from?: Date;
    to?: Date;
  };
  const result = await service.listGoodsReceipts(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createGoodsReceipt(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createGoodsReceipt(req.validated.body as CreateGoodsReceiptInput, contextFromRequest(req)),
  );
}

export async function listGoodsIssues(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as {
    page: number;
    limit: number;
    warehouseId?: string;
    workOrderId?: string;
    from?: Date;
    to?: Date;
  };
  const result = await service.listGoodsIssues(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createGoodsIssue(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createGoodsIssue(req.validated.body as CreateGoodsIssueInput, contextFromRequest(req)),
  );
}
