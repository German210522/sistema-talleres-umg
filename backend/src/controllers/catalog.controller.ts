import type { Request, Response } from 'express';
import * as workshopService from '../services/workshop.service';

export async function listPublicWorkshops(req: Request, res: Response) {
  const workshops = await workshopService.listWorkshops({
    search: req.query.search as string | undefined,
    visibility: 'PUBLIC',
    includeDrafts: false,
    take: req.query.take ? Number(req.query.take) : undefined,
    skip: req.query.skip ? Number(req.query.skip) : undefined,
  });

  res.json({ data: workshops });
}

export async function getPublicWorkshop(req: Request, res: Response) {
  const workshop = await workshopService.getWorkshopDetail(req.params.id);

  if (workshop.visibility !== 'PUBLIC') {
    return res.status(404).json({ message: 'Taller no disponible' });
  }

  res.json({ data: workshop });
}