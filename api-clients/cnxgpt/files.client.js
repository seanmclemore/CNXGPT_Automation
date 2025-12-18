import { BaseApiClient } from "../base.client";
import path from "path";
import fs from "fs";
import { Endpoints } from "./endpoints";
import { fileListSchema } from "../../schemas/files.schema";

export class FilesClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
    this.fileTypeIdMap = {
      json: "482140e0-ab13-4f41-b922-bb04878023c4",
      html: "6dba3e0a-58e7-42a2-ac60-e0cfb3c89a1a",
      csv: "03cb7c81-8c84-4dd1-a3d2-9160532aa58b",
      txt: "6191c10c-ce2e-43d8-8027-d065ce6cca84",
      docx: "d0cc097b-f7a5-4674-95c0-41b504385aae",
    };
  }

  validateGetFIleSchema(data) {
    console.log("Validating Get file schema");
    this.validateSchema(data, fileListSchema);
    console.log("Finished validating assistant  schema");
  }

  async uploadFile({ filePath, metadata = {} }) {
    try {
      const fileName = path.basename(filePath);
      const fileBuffer = fs.readFileSync(filePath);

      // Build Playwright native multipart payload: file + metadata fields
      const multipart = {
        file: {
          name: fileName,
          mimeType: "application/json", // Adjust MIME type accordingly
          buffer: fileBuffer,
        },
      };

      // Add all metadata as string fields
      for (const [key, value] of Object.entries(metadata)) {
        multipart[key] = String(value);
      }

      // Call base client's native multipart request
      return await this.makeMultipartRequest("POST", Endpoints.files.upload, multipart);
    } catch (err) {
      console.error("uploadFile error:", err);
      throw err;
    }
  }

  /**
   * Retrieves the list of files.
   *
   * @returns Response object containing status and files data.
   * @author Sean Mclemore
   */
  async getFiles() {
    return this.makeRequest("get", `${Endpoints.files.list}`);
  }
  /**
   * Deletes a file given its ID and filepath.
   *
   * @param {string} file_id - The unique identifier of the file to delete.
   * @param {string} filepath - The full path of the file to delete.
   * @param {string} [source="openai"] - The source identifier of the file (default is "openai").
   * @returns Response object containing status and deletion result.
   * @author Sean Mclemore
   */
  async deleteFile(file_id, filepath, source = "openai") {
    const payload = {
      files: [
        {
          file_id,
          filepath,
          source,
        },
      ],
    };

    return await this.makeRequest("delete", Endpoints.files.delete, payload);
  }
}
