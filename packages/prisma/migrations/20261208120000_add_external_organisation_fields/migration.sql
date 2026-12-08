-- Organisation the external owner sent the document for, shown on the signing page
ALTER TABLE "DocumentMeta" ADD COLUMN "externalOrganisationName" TEXT;
ALTER TABLE "DocumentMeta" ADD COLUMN "externalOrganisationLogoUrl" TEXT;
