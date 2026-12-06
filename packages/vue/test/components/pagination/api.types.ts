import { PaginationRoot, PaginationItem, PaginationPrevious, PaginationNext } from '@vyrnforge/vue/pagination';

const valid1: InstanceType<typeof PaginationItem>['$props'] = { current: true };
// @ts-expect-error current is boolean.
const invalid1: InstanceType<typeof PaginationItem>['$props'] = { current: 'page' };
void [valid1, invalid1];

void [PaginationRoot, PaginationItem, PaginationPrevious, PaginationNext];
