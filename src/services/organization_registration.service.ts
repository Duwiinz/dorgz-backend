import { admin, auth, db } from "../config/firebase";
import { Collections } from "../models/collections";
import { AppError } from "../shared/errors/app-error";
import {
  Organization,
  OrganizationStatus,
  SubscriptionStatus,
} from "../types";
import { CreateOrganizationDto } from "../validators/organization.validator";

export class OrganizationRegistrationService {
  constructor(
    private readonly firestore = db,
    private readonly firebaseAuth = auth
  ) {}

  async createOrganization(
    data: CreateOrganizationDto
  ): Promise<Organization> {
    const slug = await this.generateUniqueSlug(data.organizationName);

    // Check organization email
    const organizationEmailSnapshot = await this.firestore
      .collection(Collections.ORGANIZATIONS)
      .where(
        "organizationEmail",
        "==",
        data.organizationEmail.trim().toLowerCase()
      )
      .limit(1)
      .get();

    if (!organizationEmailSnapshot.empty) {
      throw new AppError(
        "Organization email already exists.",
        409,
        "ORGANIZATION_EMAIL_EXISTS"
      );
    }

    // Check executive email
    try {
      await this.firebaseAuth.getUserByEmail(
        data.executiveEmail.trim().toLowerCase()
      );

      throw new AppError(
        "Executive email already exists.",
        409,
        "EXECUTIVE_EMAIL_EXISTS"
      );
    } catch (error: any) {
      if (error.code !== "auth/user-not-found") {
        throw error;
      }
    }

    const organizationCode =
      await this.generateUniqueOrganizationCode();

    const user = await this.firebaseAuth.createUser({
      email: data.executiveEmail.trim().toLowerCase(),
      password: data.password,
      displayName: data.executiveName,
      disabled: false,
    });

    try {
      const organizationId = this.firestore
        .collection(Collections.ORGANIZATIONS)
        .doc().id;

      const now = admin.firestore.Timestamp.now();

      const organization: Organization = {
        id: organizationId,

        organizationCode,
        organizationName: data.organizationName,
        organizationShortName: data.organizationShortName,
        organizationSlug: slug,
        organizationEmail: data.organizationEmail
          .trim()
          .toLowerCase(),

        category: data.category,
        description: data.description,

        logo: {
          url: null,
          uploadedAt: null,
        },

        location: {
          country: data.country,
          state: data.state,
          lga: data.lga,
          city: data.city,
          landmark: data.landmark ?? "",
          address: data.address,
        },

        bank: {
          bankName: data.bankName,
          bankCode: data.bankCode,
          accountNumber: data.accountNumber,
          accountName: data.accountName,
        },

        executive: {
          name: data.executiveName,
          email: data.executiveEmail.trim().toLowerCase(),
          phoneNumber: data.phoneNumber,
        },

        ownerId: user.uid,
        ownerEmail: user.email!,

        subscriptionId: null,

        subscriptionStatus: SubscriptionStatus.PENDING,

        subscriptionStartedAt: null,
        subscriptionExpiresAt: null,
        gracePeriodEndsAt: null,

        status: OrganizationStatus.PENDING,

        isVerified: false,
        isActive: false,

        memberCount: 0,

        createdAt: now,
        updatedAt: now,
      };

      await this.firestore
        .collection(Collections.ORGANIZATIONS)
        .doc(organizationId)
        .set(organization);

      return organization;
    } catch (error) {
      // Rollback Firebase Auth user
      await this.firebaseAuth.deleteUser(user.uid);

      throw error;
    }
  }

  private async generateUniqueSlug(
    name: string
  ): Promise<string> {
    let slug = this.generateSlug(name);
    let counter = 1;

    while (true) {
      const snapshot = await this.firestore
        .collection(Collections.ORGANIZATIONS)
        .where("organizationSlug", "==", slug)
        .limit(1)
        .get();

      if (snapshot.empty) {
        return slug;
      }

      counter++;
      slug = `${this.generateSlug(name)}-${counter}`;
    }
  }

  private async generateUniqueOrganizationCode(): Promise<string> {
    while (true) {
      const code = this.generateOrganizationCode();

      const snapshot = await this.firestore
        .collection(Collections.ORGANIZATIONS)
        .where("organizationCode", "==", code)
        .limit(1)
        .get();

      if (snapshot.empty) {
        return code;
      }
    }
  }

  private generateOrganizationCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let random = "";

    for (let i = 0; i < 6; i++) {
      random += chars.charAt(
        Math.floor(Math.random() * chars.length)
      );
    }

    return `DORGZ-${random}`;
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }
}

export const organizationRegistrationService =
  new OrganizationRegistrationService();
  