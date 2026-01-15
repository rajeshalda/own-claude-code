/**
 * Configuration management with validation
 */
import dotenv from 'dotenv';
import { AzureOpenAIConfig } from '../types';

dotenv.config();

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export function loadConfig(): AzureOpenAIConfig {
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4.1';
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-08-01-preview';

  if (!apiKey) {
    throw new ConfigError(
      'AZURE_OPENAI_API_KEY is required. Please set it in your .env file.'
    );
  }

  if (!endpoint) {
    throw new ConfigError(
      'AZURE_OPENAI_ENDPOINT is required. Please set it in your .env file.'
    );
  }

  // Validate endpoint format
  try {
    new URL(endpoint);
  } catch {
    throw new ConfigError(
      `Invalid AZURE_OPENAI_ENDPOINT: ${endpoint}. Must be a valid URL.`
    );
  }

  return {
    apiKey,
    endpoint,
    deploymentName,
    apiVersion,
  };
}

export function validateConfig(config: AzureOpenAIConfig): void {
  if (!config.apiKey || config.apiKey.trim().length === 0) {
    throw new ConfigError('API key cannot be empty');
  }

  if (!config.endpoint || config.endpoint.trim().length === 0) {
    throw new ConfigError('Endpoint cannot be empty');
  }

  if (!config.deploymentName || config.deploymentName.trim().length === 0) {
    throw new ConfigError('Deployment name cannot be empty');
  }
}
