import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData } from '../../lib/response.ts';
import * as service from './procurement.service.ts';
import type {
  CreatePurchaseOrderInput,
  CreateRequisitionInput,
  CreateSupplierContactInput,
  CreateSupplierInput,
  CreateSupplierRatingInput,
  ListPurchaseOrdersQuery,
  ListRequisitionsQuery,
  ListSuppliersQuery,
  UpdatePurchaseOrderInput,
  UpdateRequisitionInput,
  UpdateSupplierInput,
} from './procurement.validation.ts';

export async function listSuppliers(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListSuppliersQuery;
  const result = await service.listSuppliers(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getSupplier(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getSupplier(req.auth!.user, id));
}

export async function createSupplier(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createSupplier(req.validated.body as CreateSupplierInput, contextFromRequest(req)));
}

export async function updateSupplier(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateSupplier(id, req.validated.body as UpdateSupplierInput, contextFromRequest(req)));
}

export async function createSupplierContact(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendCreated(
    res,
    await service.createSupplierContact(
      id,
      req.validated.body as CreateSupplierContactInput,
      contextFromRequest(req),
    ),
  );
}

export async function createSupplierRating(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendCreated(
    res,
    await service.createSupplierRating(
      id,
      req.validated.body as CreateSupplierRatingInput,
      contextFromRequest(req),
    ),
  );
}

export async function listRequisitions(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListRequisitionsQuery;
  const result = await service.listRequisitions(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getRequisition(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getRequisition(req.auth!.user, id));
}

export async function createRequisition(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createRequisition(req.validated.body as CreateRequisitionInput, contextFromRequest(req)));
}

export async function updateRequisition(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateRequisition(id, req.validated.body as UpdateRequisitionInput, contextFromRequest(req)));
}

export async function submitRequisition(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.submitRequisition(id, contextFromRequest(req)));
}

export async function decideRequisition(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { decision, comment } = req.validated.body as { decision: 'APPROVED' | 'REJECTED'; comment?: string };
  sendData(res, await service.decideRequisition(id, decision, comment, contextFromRequest(req)));
}

export async function cancelRequisition(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.cancelRequisition(id, comment, contextFromRequest(req)));
}

export async function listPurchaseOrders(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListPurchaseOrdersQuery;
  const result = await service.listPurchaseOrders(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getPurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getPurchaseOrder(req.auth!.user, id));
}

export async function createPurchaseOrder(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createPurchaseOrder(req.validated.body as CreatePurchaseOrderInput, contextFromRequest(req)),
  );
}

export async function updatePurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(
    res,
    await service.updatePurchaseOrder(id, req.validated.body as UpdatePurchaseOrderInput, contextFromRequest(req)),
  );
}

export async function submitPurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.submitPurchaseOrder(id, contextFromRequest(req)));
}

export async function decidePurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { decision, comment } = req.validated.body as { decision: 'APPROVED' | 'REJECTED'; comment?: string };
  sendData(res, await service.decidePurchaseOrder(id, decision, comment, contextFromRequest(req)));
}

export async function sendPurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.sendPurchaseOrder(id, comment, contextFromRequest(req)));
}

export async function cancelPurchaseOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.cancelPurchaseOrder(id, comment, contextFromRequest(req)));
}
